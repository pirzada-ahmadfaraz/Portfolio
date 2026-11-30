---
title: short, specific title of the finding
target: organisation or "a fintech platform" if it can't be named
class: vulnerability class, e.g. idor, ssrf, broken authentication
severity: critical
status: patched
date: 2026-01-31
summary: One sentence on what the bug was and what it exposed.
draft: true
---

<!--
How to add a write-up:
1. Copy this file to src/writeups/<slug>.md (the filename becomes the URL: /writeups/<slug>).
2. Fill the header above. severity: critical | high | medium | low.
   status: patched | disclosed | submitted. date: YYYY-MM-DD (the day you reported it).
3. Keep draft: true while writing. Drafts show on localhost only.
   Flip to draft: false only once the issue is fixed and you're allowed to publish.
4. Redact every hostname, ID, token and piece of personal data before publishing.
-->

## tl;dr

Two or three sentences: the target, the bug, the impact, the outcome.

## recon

How you picked the target and mapped the attack surface.

## the bug

What was wrong, in plain words, and why it was exploitable.

## proof of concept

```http
GET /api/<redacted> HTTP/1.1
Host: <redacted>
```

## impact

- what an attacker could read or change
- how many users or records were affected

## the fix

What the vendor changed, and how you confirmed it on retest.

## timeline

| date | event |
| --- | --- |
| 2026-01-31 | reported |
| 2026-02-07 | fix confirmed |

## takeaways

What other developers should learn from this one.
