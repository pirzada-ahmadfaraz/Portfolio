---
title: a malicious filename executed javascript on a file-transfer site
target: a european file-transfer service (via a public bug-bounty program)
class: dom-based xss
severity: medium
status: patched
date: 2026-10-13
summary: Selecting a local file whose name contained HTML ran attacker JavaScript in the site's origin — the "unsupported file" error passed the filename through a trust-HTML API straight into innerHTML, no upload required.
rank: 6
draft: false
---

> Reported under coordinated disclosure; the service name is redacted. CVSS 3.1 **6.1** (`AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N`).

## tl;dr

On a large-file transfer site, picking a local file with a bad extension triggers an "unsupported file" error. That error message concatenated the raw **filename** into HTML, passed the whole thing through the framework's "trust this HTML" bypass, and assigned it to `innerHTML`. So a file named with an `<img onerror=…>` executed script in the site's origin the instant the validation alert appeared. No upload, no transfer, no account — just selecting the file in the picker.

## how i analysed it

Client-side validation errors are a good XSS hunting ground because they echo user input (the filename, the size, the type) and developers often format them as HTML for styling. I looked at what the "unsupported file" path does with the filename and found it built an HTML-formatted message and then deliberately marked it trusted with the framework's `bypassSecurityTrustHtml` API before assigning to `innerHTML`. That bypass is meant for developer-controlled HTML; here it was wrapping a value that came straight from the user's filesystem.

One wrinkle made it a proper analysis exercise: the plain `/` route now redirects to a newer marketing app. But requesting the shell with a matrix-parameter-only path segment (`/;<param>`) still served the old Angular app, which canonicalised back to `/` and rendered the vulnerable upload screen. So the vulnerable bundle was still reachable in production at the time.

## the bug

The filename reaches an HTML sink through an explicit trust bypass:

```javascript
// filename comes from the OS file picker — fully attacker-chosen
const msg = `Unsupported file: <b>${file.name}</b>`;
alert.message = sanitizer.bypassSecurityTrustHtml(msg);  // trust bypass on untrusted input
// → component assigns alert.message to innerHTML
```

Marking attacker input as trusted HTML defeats the framework's built-in escaping, so the `<img onerror>` in the filename becomes live DOM.

## proof of concept (redacted)

On macOS/Linux (filesystems that allow angle brackets in names), create a file whose name carries an inert marker handler, then select it on the site:

```bash
touch 'proof<img src=x onerror="document.documentElement.dataset.proof=1">.html'
```

```
open the (then still-live) transfer screen  →  select the file
  → extension validation fails → builds the HTML error message
  → bypassSecurityTrustHtml(...) → innerHTML
  → onerror fires → data-proof=1 set in the site origin   (no upload)
```

The route and bundle were revalidated before reporting (the shell returned `200` and loaded the production bundle, hash recorded). The payload set only a local DOM marker — no upload, no transfer, no data read, no external callback.

## impact

- Script execution in the file-transfer origin from a victim simply choosing a file an attacker named (e.g. a file delivered in a ZIP, or social-engineered).
- Runs in the service's origin, so it can reach anything that origin can — session state, page actions.

## the fix

Reported with the reachability detail (the matrix-parameter route still served the vulnerable bundle) so it wouldn't be dismissed as dead code. The fix is to stop wrapping the filename in `bypassSecurityTrustHtml` — let the framework escape it, or insert the filename with text binding instead of HTML.

> **status:** reported through the program and fixed.

## takeaways

A "trust this HTML" API is a loaded gun pointed at whatever you pass it; the one thing you must never hand it is user input, and a filename is user input. Also worth the extra ten minutes: when the obvious route redirects away, check whether the old bundle is still reachable another way before assuming a bug is dead — here it was one matrix parameter away from live.
