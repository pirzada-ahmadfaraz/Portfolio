---
title: bulk account api leaked cross-platform gaming identities
target: a global game publisher (via a public bug-bounty program)
class: broken access control
severity: high
status: patched
date: 2026-01-23
summary: A bulk account-lookup API returned linked PlayStation, Xbox and Steam identities for any account, with public client credentials and no rate limiting — enough to de-anonymise users at scale.
rank: 9
draft: false
---

> Reported through the program's bug-bounty platform. The publisher's name and exact service hostnames are redacted.

## tl;dr

A game publisher's account service had a bulk lookup API that returned each account's *external* authentication links — the PlayStation, Xbox and Steam identities connected to it. It accepted OAuth tokens minted from client credentials that ship inside the game clients and are effectively public, so no victim interaction was needed. It also took up to 100 account IDs per request with no rate limiting, so the two issues together let someone map linked gaming identities across platforms in bulk. I reported it through the program and it has since been fixed.

## why i looked here

Account systems that span several gaming platforms have to store the links between them somewhere, and bulk endpoints are where privacy leaks tend to hide. A single lookup returning a bit too much is easy to miss; the same field multiplied across a bulk call is a harvesting primitive. So after mapping the account service I focused on two things: what the bulk lookup returns per account, and whether anything stops me from calling it repeatedly.

The first surprise was authentication. The token didn't need a real user to log in — credentials embedded in the shipped game clients were enough to obtain one. That removed the usual "requires a victim" caveat entirely.

## the bug

Two weaknesses that compound:

1. **Over-exposed bulk response.** The bulk account endpoint returned cross-platform external-auth data — PlayStation Network IDs and usernames, Xbox XUIDs and gamertags, Steam ID64 values (which link straight to a public profile), and other platform linkages — for accounts the caller had no relationship with.
2. **No rate limiting.** The endpoint accepted 100 IDs per request and never throttled. Twenty rapid requests all returned `200 OK` with no `429`. At that rate the account space can be walked at roughly 480,000 accounts per hour.

On their own, each is limited. Together they turn "look up one account" into "enumerate linked identities across the whole platform."

## proof of concept (redacted)

Mint a token from the public client credentials, then call the bulk lookup — credentials and IDs masked:

```http
POST /<oauth-token-endpoint> HTTP/1.1
Host: <redacted-account-service>
Authorization: Basic <public-client-credentials — redacted>

grant_type=client_credentials
```

```http
GET /<bulk-account-endpoint>?id=<id1>&id=<id2>&…  HTTP/1.1   (up to 100 ids)
Host: <redacted-account-service>
Authorization: Bearer <token-from-step-1>
```

The response linked internal accounts to external platform identities:

```
HTTP/1.1 200 OK

[ { "id": "<redacted>",
    "<linked-accounts>": {
      "playstation": { "<display-name>": "••••" },
      "xbox":        { "<display-name>": "••••" },
      "steam":       { "<steam-id64>":   "7656••••••••••••" }
    } },
  … up to 100 per request, no 429 on repeat … ]
```

## impact

- De-anonymises users across gaming platforms by linking one account to its PSN, Xbox and Steam identities.
- A Steam ID64 resolves directly to a public profile, which can expose a real name or friends list.
- Enables cross-platform stalking and targeted harassment.
- With no rate limiting and public credentials, it scales to mass harvesting rather than one-off lookups.

## the fix

Submitted via the program with the two findings paired: the over-exposed response as the core issue and the missing rate limit as the amplifier, since together they raise the real-world impact.

The right remediation is to stop returning other users' external-auth links from a bulk endpoint at all, and to add strict per-client and per-account rate limiting with `429` responses so the surface can't be walked even if some data must remain.

> **status:** reported through the program and fixed.

## takeaways

"Public" credentials baked into a client are still credentials an attacker has. If an endpoint trusts them, treat it as unauthenticated. And a field that's acceptable in a single response can become a privacy incident the moment it's served in bulk with no rate limit — the access-control question isn't just *what* you return, it's *how fast and how much*.
