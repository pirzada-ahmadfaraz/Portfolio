---
title: an org admin could write to the account owner's record and trigger their security emails
target: an account-management console (via a public bug-bounty program)
class: broken function-level authorization
severity: medium
status: patched
date: 2026-10-14
summary: The console blocked admins from managing the owner in its UI, but the backend only enforced that rule for some operations — so an admin could read and write the owner's profile and fire owner-addressed security emails by calling the API directly.
rank: 5
draft: false
---

> Reported under coordinated disclosure; provider and console hostnames redacted. Broken Function-Level Authorization (OWASP API5:2023 / CWE-285). Confirmed on an operator-owned, same-organisation fixture (A = owner, B = admin).

## tl;dr

In the account-management console, the **owner** sits strictly above **admin** in the hierarchy, and the UI enforces that — the client bundle has explicit guards blocking an admin from managing the owner. But those guards were only client-side. The backend checked "is the caller an admin?" without also checking "is the target *not* the owner" for several operations. So an admin of a shared organisation could call the API directly and read the owner's full record, write to the owner's profile, and trigger the provider's security emails to the owner's inbox. Textbook BFLA: authorization present in the client, missing on the server for the same policy.

## how i analysed it

The giveaway was the client bundle. It contained precise guards that *state the intended policy* — an admin must not edit the owner's role, must not delete the owner, must not act on the owner in the detail view:

```javascript
// simplified from the client bundle
canChangeRole = () => targetUser.type !== 'owner' || currentUser.isOwner();
canDeleteUser = () => !(targetUser.type === 'owner' && !currentUser.isOwner());
```

When the client knows a rule that precisely, the only question is whether the server knows it too. I set up an operator-owned fixture — one organisation, A as owner, B as admin, same `account_id` — and replayed the user-management calls from B's admin session straight to the API, skipping the UI guards. The server enforced the rule for *some* fields and not others, which is the signature of BFLA.

## the bug

The backend *did* enforce the hierarchy where someone had thought about it — trying to promote the owner's `type` was correctly rejected:

```
PATCH …/user/{owner_id}   {"type":"owner"}
  → 422 "only the owner can add an owner"        (policy IS known server-side)
```

But the same protection was missing on three other primitives (reading the record, writing the profile, and triggering security emails through two endpoints), all reachable from a plain admin session:

```
GET   …/account/{acct}/user/{owner_id}                       → 200  (reads owner's full record)
PATCH …/account/{acct}/user/{owner_id}  {"description":"…"}  → 200  (writes owner's profile, persisted)
POST  …/user/{owner_id}/<password-reset-email>             → 200  (owner-addressed security email)
POST  …/user/{owner_id}/<security-warning-email>            → 200  (owner-addressed security email)
```

Three consecutive security-email calls in the same session all returned `200` — no rate limit demonstrated. The mail body is server-generated (no attacker text is echoed), but *triggering* it is admin-controlled.

## proof of concept (redacted)

From B's admin session against the operator-owned fixture, with `{acct}` and `{owner_id}` masked:

```http
PATCH /api/…/account/{acct}/user/{owner_id} HTTP/1.1
Host: <redacted-console>
Content-Type: application/json

{"description":"<attacker-controlled value>"}
```

```
→ 200 OK   — value persisted on the owner's record, visible on the owner-side readback
```

The value was reversible and was reverted; the fixture was operator-owned on both sides.

## impact

- A sub-owner-level admin crosses a vertical privilege boundary: reads the owner's identity, phone and security metadata, and writes to the owner's profile.
- Can fire the provider's own security-warning and password emails at the owner repeatedly, with no rate limit shown — a clean phishing/annoyance primitive that carries the provider's trusted branding.

## the fix

Reported with the paired evidence: the *blocked* `type` write (proving the policy is known to the backend) next to the *allowed* profile write and email triggers (proving it isn't enforced there). The fix is to apply the same "target must not be the owner unless the actor is the owner" check on the server for every user-management operation, not just role changes, and to rate-limit the security-email triggers.

> **status:** reported through the program and fixed.

## takeaways

Client-side guards document intent; they never enforce it. When a bundle tells you the exact rule, treat that as a to-do list of server checks to test — one by one, by calling the API directly. BFLA hides in the gap between the operations someone remembered to protect and the ones they didn't.
