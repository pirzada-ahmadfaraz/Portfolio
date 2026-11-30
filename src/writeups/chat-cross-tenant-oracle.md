---
title: a cross-tenant oracle that confirmed another workspace's hidden objects
target: a european cloud & productivity suite (via a public bug-bounty program)
class: cross-tenant information disclosure
severity: medium
status: patched
date: 2026-10-13
summary: The chat API returned 403 for real objects in another tenant's workspace but 404 for impossible ones, so an outsider could confirm whether a given team, channel, user or workspace name actually existed.
rank: 8
draft: false
---

> Reported under coordinated disclosure; provider and product hostnames redacted. CVSS 3.1 **4.3** (`AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N`).

## tl;dr

The team-chat API correctly refused to hand an outsider another workspace's data — bodies, members and messages all stayed private. But it gave away *existence*: a real object belonging to another tenant returned `403 unauthorized`, while a nonexistent identifier returned `404 not found`. That difference is an oracle. From my own workspace I could confirm whether a specific team, channel, user, or even a guessed workspace **name** existed in someone else's tenant, without ever seeing its contents.

## how i analysed it

Multi-tenant APIs have to answer two different "no"s carefully: "you can't see this" and "this doesn't exist." If those two cases return different statuses, the API leaks existence across the tenant boundary even when it protects the data. So I set up two separately controlled workspaces, A and B, took known-good object IDs from B, and asked for them from A's session — then compared those responses against requests for impossible identifiers. The statuses diverged cleanly.

## the bug

Same endpoints, two kinds of target, two distinguishable answers:

```
from workspace A, requesting workspace B's real objects:
  GET /api/…/teams/{B_real_team}       → 403  forbidden
  GET /api/…/channels/{B_real_channel} → 403
  GET /api/…/users/{B_real_user}       → 403

from workspace A, requesting impossible identifiers:
  GET /api/…/teams/{nonexistent}       → 404  not found
```

The name-based route leaked the same signal without needing a UUID first, so a caller could confirm a *guessed* workspace slug:

```
GET /api/…/teams/name/{guessed_slug}   → 403 if it exists, 404 if not
```

## proof of concept (redacted)

Two controlled workspaces; B's real IDs vs impossible IDs, queried from A:

```
object belongs to another tenant AND exists  → 403
object does not exist                         → 404
      ⇒ 403-vs-404 confirms existence across the tenant boundary
```

The authorization layer did its main job — no team body, channel, profile, membership list, or post was ever returned. The finding is bounded to existence disclosure, and I reported it as exactly that, no more.

## impact

- Lets an authenticated outsider confirm which workspaces, teams, channels and users exist in other tenants, and validate guessed workspace names.
- Useful for targeting and recon (confirming an organisation uses the platform, enumerating valid names) even though no content is exposed.

## the fix

Reported with the paired `403`/`404` captures and an explicit statement of the limits — this is existence disclosure only. The fix is to return an indistinguishable response (the same `404`, or the same `403`) for "forbidden" and "nonexistent" across the tenant boundary, including on the name-based route.

> **status:** reported through the program and fixed.

## takeaways

Protecting the data isn't the whole job in a multi-tenant system; the *shape* of your refusals is also information. When "forbidden" and "doesn't exist" look different, you've built an existence oracle for free. Honesty about scope matters too — this one confirms existence and nothing more, and the write-up says so rather than inflating it.
