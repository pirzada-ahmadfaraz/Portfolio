---
title: stored xss in an office editor's "unsafe link" warning dialog
target: a european cloud & productivity suite (via a public bug-bounty program)
class: stored xss
severity: high
status: patched
date: 2026-10-13
summary: A document's hyperlink target was pasted as raw HTML into the editor's own "this link may be unsafe" warning, so the warning that was meant to protect the user executed attacker JavaScript before they could decline it.
rank: 4
draft: false
---

> Reported under coordinated disclosure; provider and product hostnames redacted. CVSS 3.1 **8.7** (`AV:N/AC:L/PR:L/UI:R/S:C/C:H/I:H/A:N`).

## tl;dr

The integrated office editor shows a warning when you click a link it considers unsafe. The warning message was built by pasting the link's target straight into an HTML template and handing it to jQuery as HTML. So a `.docx` whose hyperlink target *was* HTML executed its own event handlers the instant the warning dialog rendered — before the recipient chose **Yes** or **No**. The irony is the point: the safety dialog was the sink. Confirmed with two controlled accounts, the victim read-only.

## how i analysed it

Warning and confirmation dialogs are a classic blind spot: they're built from "untrusted" strings (that's why they're warning you), but they're often assembled with string replacement and injected as HTML. I pulled the deployed editor bundle and followed the hyperlink click handler to see how the target string travelled to the screen. It went: document relationship value → classified as non-HTTP → dropped into the warning message → `String.replace` into an HTML template → `$(...)` as HTML → appended to the DOM. No encoding anywhere on that path. That's a sink, and the "unsafe link" branch is reached precisely by a link the editor already distrusts.

## the bug

The hyperlink handler routes anything that isn't plain `http`/`email` into the warning modal:

```javascript
function onHyperlinkClick(url) {
  var type = editor.getUrlType(url);
  (type === Http || type === Email)
    ? window.open(url, "_blank")
    : showWarningDialog({ message: OPEN_WARNING_TEXT.replace("%1", url || "") });
}
```

and the modal nests that message as unescaped HTML:

```javascript
var warningBody = '<div class="warning-body"><span class="message">{message}</span></div>';
modal = $( template.replace(/{body}/g, warningBody.replace(/{message}/g, options.message)) )
          .appendTo(container);   // parsed as HTML → inline handlers fire on create
```

No sanitisation sits between the document's hyperlink relationship value and this `$(...)`. The editor iframe also carried no `sandbox` attribute and the index response had no CSP capable of blocking the inline handler.

## proof of concept (redacted)

Account A crafted a macro-free `.docx` whose external hyperlink *relationship* contained an HTML element with an `onerror` handler (using only a malformed local `data:` image — no network). Shared read-only to B. When B Ctrl-clicked the visible link, the editor built its "unsafe link" warning, the handler fired on render, and a nonce marker was set on the editor document — before B answered the dialog.

```
B opens shared .docx (read-only) → Ctrl-clicks the link
  → editor classifies target as "unsafe" → builds warning dialog
  → attacker HTML in the message executes on render   (before Yes/No)
  → data-proof=<nonce> set on the editor DOM
```

Two separately cleaned runs: first an inert custom element to prove cross-account HTML interpretation, then the `onerror` marker. Zero target and zero third-party requests during activation, zero `window.open`. Marker removed, warning declined, share revoked, file and folder deleted.

## impact

- Attacker JavaScript runs in a read-only recipient's authenticated editor session.
- The trigger is a single Ctrl-click on a link, and the malicious execution happens *before* the user can decline the warning that was supposed to protect them.

## the fix

Reported with the deployed sink code, the two controlled runs and the note that the editor iframe lacked `sandbox` and a blocking CSP. The fix is to HTML-encode the link target before it enters the warning message (and defence-in-depth: add a CSP and sandbox the editor frame).

> **status:** reported through the program and fixed.

## takeaways

A security warning built with string concatenation and injected as HTML is worse than no warning — it's a sink that the product reaches *on purpose* for exactly the inputs it distrusts most. Encode untrusted data at the sink, every time, including inside the dialogs whose job is to describe that untrusted data.
