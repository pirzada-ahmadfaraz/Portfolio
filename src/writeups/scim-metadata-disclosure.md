---
title: unauthenticated scim endpoints leaked the employee directory schema
target: an enterprise identity (scim) provisioning bridge
class: missing authentication
severity: medium
status: patched
date: 2026-06-30
summary: Four SCIM provisioning endpoints answered unauthenticated requests, revealing the full employee attribute model, the auth scheme, and a 50,000-result filter cap — a blueprint for attacking the directory once a token is obtained.
rank: 11
draft: false
---

> The organisation and the bridge hostname are redacted. The user and group endpoints themselves were correctly protected; what leaked was the metadata around them.

## tl;dr

A SCIM provisioning bridge — the service that syncs an employee directory into a SaaS tool — exposed its metadata endpoints without authentication. `ServiceProviderConfig`, `ResourceTypes`, `Schemas` and `ping` all answered anonymous GET requests with full JSON. That handed over the complete employee attribute model (usernames, names, emails, phone numbers), the authentication scheme in use, and a filter cap of 50,000 results per query. The actual `/Users` and `/Groups` endpoints were correctly locked behind a Bearer token, so this is pre-attack intelligence rather than a direct data leak — but it's exactly the map you'd want before going after the directory.

## why i looked here

SCIM bridges follow a strict, predictable layout, which cuts both ways: the metadata endpoints (`/ServiceProviderConfig`, `/ResourceTypes`, `/Schemas`) are defined by the standard, so you know their paths before you start. Many deployments lock down `/Users` and `/Groups` but forget that the metadata routes are just as sensitive, because they describe the directory's shape. So the first thing I did was request each metadata path unauthenticated, plus the bridge's `ping` health check, and see which ones answered.

All four did. To be sure the responses were live and not cached, I sent the same request three times and watched the `request-id` header change on each — confirming the service was genuinely answering each anonymous call.

## the bug

Four endpoints returned `HTTP 200` with real JSON to requests carrying no credentials:

- `ServiceProviderConfig` — the auth scheme (`oauthbearertoken`), supported operations (PATCH, filtering), and a filter cap of `maxResults: 50000`.
- `ResourceTypes` — the directory's object types (`User`, `Group`) and their endpoints.
- `Schemas` — the full attribute model: `userName`, `givenName`, `familyName`, `displayName`, `emails`, `phoneNumbers`, and the group schema.
- `ping` — a plain `pong`, confirming the bridge is live.

Individually these look harmless. Together they tell an attacker precisely how to construct valid, high-yield queries against the directory the moment they get a token — including that a single filter can ask for 50,000 records.

## proof of concept (redacted)

An anonymous request to a metadata endpoint — host redacted:

```http
GET /ServiceProviderConfig HTTP/2
Host: <redacted-scim-bridge>
Accept: application/json
```

```
HTTP/2 200
Content-Type: application/json
request-id: <unique per request — confirms a live response>

{ "authenticationSchemes": [ { "type": "oauthbearertoken", … } ],
  "filter": { "supported": true, "maxResults": 50000 },
  "patch":  { "supported": true } }
```

For contrast, the sensitive endpoints behaved correctly:

```
GET /Users   → 401  (SCIM-formatted "unauthorized")
GET /Groups  → 401
```

## impact

- Reveals the full employee attribute model and the directory's structure.
- Confirms the authentication scheme and a 50,000-result filter cap, so an attacker who later obtains a token can pull the directory efficiently in a few large queries.
- Acts as reconnaissance that quietly raises the severity of any future token leak.

## the fix

Disclosed with the three repeated probes (and their changing `request-id` headers) as proof the responses were live. The remediation is simply to require the same Bearer token on the metadata endpoints that already protects `/Users` and `/Groups` — the standard allows it, and there's no reason for `ServiceProviderConfig`, `ResourceTypes` or `Schemas` to be world-readable.

> **status:** reported and fixed.

## takeaways

Not every finding is a data dump, and that's worth writing up honestly. Metadata disclosure doesn't leak records, but it removes an attacker's guesswork and makes the next step cheaper — which is why "it's only the schema" is the wrong instinct. Protect the whole surface consistently; a lock on the front door means little if the blueprints are taped to the window.
