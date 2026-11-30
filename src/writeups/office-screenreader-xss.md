---
title: stored xss through a spreadsheet's screen-reader announcements
target: a european cloud & productivity suite (via a public bug-bounty program)
class: stored xss (accessibility sink)
severity: high
status: patched
date: 2026-10-13
summary: Ordinary cell text in a shared spreadsheet was written into the screen-reader live region with innerHTML, so plain worksheet content became executable HTML for a read-only recipient using assistive tech.
rank: 3
draft: false
---

> Reported under coordinated disclosure; provider and product hostnames redacted. CVSS 3.1 **8.7** (`AV:N/AC:L/PR:L/UI:R/S:C/C:H/I:H/A:N`).

## tl;dr

No macro, no hidden project, no hyperlink, no external relationship — just text in a cell. The editor's spreadsheet Screen Reader announces the selected cell by writing its text into an accessibility live region with `innerHTML`. So a value like `<img src=x onerror=…>` sitting in a normal shared cell became live DOM and executed for a read-only recipient the moment they enabled Screen Reader and selected that cell. This is the quietest of the three editor XSS paths: ordinary worksheet text, a different parser, a different sink.

## how i analysed it

After the macro and hyperlink paths, I wanted to know whether *plain content* could reach an HTML sink anywhere in the editor. Accessibility code is a good place to look because announcements are built from user content and are often assembled with `innerHTML` for convenience. I traced how a selected cell's text reaches the screen: the parser XML-decodes the workbook's shared strings, keeps the decoded string as the cell's text, and the Screen Reader writes the selected cell's text into its live region using `innerHTML`. Because the string was already XML-decoded by the parser, markup in the shared string survives all the way to that sink intact.

## the bug

The accessibility announcement uses an HTML sink on attacker-influenced text:

```javascript
// selected cell text (already XML-decoded from the shared strings)
screenReaderRegion.innerHTML = announcementFor(selectedCell);  // markup becomes live DOM
```

No encoding between the shared-string value and the live region. An `onerror`/`onload` handler in the cell text therefore runs when the announcement is written.

## proof of concept (redacted)

A uploaded an ordinary `.xlsx` whose cell `B1` contained a single invalid local `data:` image with an `onerror` handler setting a nonce attribute — no macro, no network. Shared read-only to B (`can_read:true`, `can_write:false`). After B enabled Screen Reader and moved from `A1` to `B1`, the nonce attribute appeared on the editor document.

```
B opens shared .xlsx (read-only) → enables Screen Reader → selects B1
  → cell text written to the live region via innerHTML
  → onerror fires → data-proof=<nonce> set on the editor DOM
```

Zero payload HTTP requests, zero third-party requests, zero popups, zero page errors. Marker and element removed, share revoked, file and folder deleted (both `404`), parent baseline restored.

## impact

- Script execution in a read-only recipient's editor session from nothing but cell text.
- Needs the recipient to use Screen Reader and select the cell — a real precondition — but requires no edit permission and no attacker action in the victim's browser.
- Users who rely on assistive technology are precisely the ones exposed, which makes the accessibility sink especially worth fixing.

## the fix

Reported alongside the macro and hyperlink findings as a *distinct* issue — different carrier (ordinary text), different code path (parser → accessibility), different sink (`innerHTML` live region). The fix is to set the announcement with `textContent` (or encode before insertion) so cell text can never be parsed as HTML.

> **status:** reported through the program and fixed.

## takeaways

Accessibility code handles the same untrusted content as everything else, and `innerHTML` is just as dangerous in a live region as anywhere else. "It's only the text the user typed in a cell" is still attacker-controlled when the cell came from a shared file — reach for `textContent` by default and treat every `innerHTML` as a sink to justify.
