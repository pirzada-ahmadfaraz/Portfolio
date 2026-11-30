---
title: broken authentication exposed 91,000+ customer records
target: a logistics & supply-chain enterprise
class: broken authentication
severity: critical
status: patched
date: 2026-06-13
summary: A customer-facing API checked for an authorization header but never validated it, so any token — even a junk one — returned 91,000+ customer records and shipping documents.
rank: 10
draft: false
---

> The organisation is a large logistics enterprise; its name and all hostnames are redacted here. The finding and record count are real.

## tl;dr

A customer-facing API required an `Authorization` header but never actually verified the token inside it. The check was cosmetic: the server looked for the header, saw one, and served the data without confirming the token was valid, unexpired, or issued to the caller. Any value passed the gate. Behind it sat more than 91,000 customer records along with shipping documents. I reported it through responsible disclosure and the organisation confirmed the fix.

## why i looked here

When an API returns an obvious `401 Unauthorized` with no header and a `200 OK` with one, the interesting question is *what makes the difference*. Sometimes it's a real signature check. Often it's just "is a token present?" The fastest way to tell them apart is to send a token that is clearly wrong — random characters, an expired one, one signed with the wrong key — and see whether the server notices.

Here it didn't. A deliberately invalid token got the same `200 OK` and the same data as a real one. That single comparison turned a "protected" endpoint into a public one.

## the bug

The endpoint's authorization logic stopped at *presence*. It confirmed an `Authorization` header existed and then trusted it. It never:

- verified the token's signature,
- checked whether it had expired, or
- confirmed the records being returned belonged to the caller.

So the header was theatre. Any request carrying any token string was handed the full response.

## proof of concept (redacted)

Same endpoint, two tokens — one real, one deliberate garbage:

```http
GET /api/<customer-records-endpoint> HTTP/1.1
Host: <redacted-logistics-api>
Authorization: Bearer <any-invalid-token>
```

Both returned the same thing:

```
HTTP/1.1 200 OK
Content-Type: application/json

{
  "customers": [
    { "name": "A••••", "email": "a•••@•••", "phone": "+•• ••••••••••",
      "address": "••••", "shipment_ref": "••••" },
    … 91,000+ records …
  ]
}
```

The response also linked through to shipping documents. Getting a full `200 OK` with real customer data from a request whose token was invalid on its face is the whole finding — no valid account was ever needed.

## impact

- 91,000+ customer records readable without valid credentials — names, contact details, addresses and shipment references.
- Shipping documents exposed alongside the records.
- No account, no special role, no insider access required: a single request reached the data.

## the fix

I disclosed with the paired requests (valid vs invalid token) showing identical responses, plus the record count, and did not download or retain customer data beyond what was needed to prove the issue.

The organisation corrected the token validation so the API now rejects invalid and expired tokens, and confirmed the fix. On retest the same invalid-token request returned an authorization error instead of data.

## takeaways

"Is there a token?" and "is this token valid?" are different questions, and only the second one is authentication. A header check that never verifies the signature or expiry gives the appearance of access control with none of the substance. Validate the token on every request, and scope the response to the authenticated caller so one account can never read another's data.
