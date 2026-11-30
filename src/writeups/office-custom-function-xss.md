---
title: promptless stored xss via a spreadsheet's hidden javascript project
target: a european cloud & productivity suite (via a public bug-bounty program)
class: stored xss (sandbox escape)
severity: high
status: patched
date: 2026-10-13
summary: An XLSX could carry a JavaScript custom function that ran automatically, with no dialog, in a read-only recipient's integrated office editor — escaping the macro sandbox to reach the editor DOM.
rank: 1
draft: false
---

> Reported through a public bug-bounty program under coordinated disclosure. The provider and the exact product hostnames are redacted; the technique is reproduced faithfully. CVSS 3.1 **8.7** (`AV:N/AC:L/PR:L/UI:R/S:C/C:H/I:H/A:N`).

## tl;dr

The suite's integrated online spreadsheet editor stores a JavaScript project inside the `.xlsx` package itself. An ordinary user could put JavaScript in that project, share the spreadsheet **read-only**, and get script execution in the recipient's editor the moment they opened the file — no macro prompt, no "enable content", no click. I confirmed it end to end with two controlled accounts (A shares, B opens read-only) and verified the payload reached the editor DOM. I then traced why the macro sandbox failed to contain it, showed that the quieter of the two trigger paths needs no autostart flag at all, and had a second independent run reproduce the same result before reporting.

## how i analysed it

The editor clearly *intended* to sandbox macros — it shadows `Function`, `window`, `document` and `globalThis`, temporarily swaps out `Function.prototype.constructor`, and gates network access behind a permission wrapper. So the interesting question wasn't "can a macro run" but "does the sandbox actually hold for the whole lifetime of the script." I worked through the evaluator's control flow and found two gaps:

1. There are **two** automatic entry points, not one. An outer macro runs when marked `autostart:true` — but every *nested custom function* is evaluated during workbook initialisation with no outer macro, no `autostart` key, and no worksheet formula. The custom-function loader never consults the "disable autostart macros" setting, so turning off the obvious autostart callback doesn't close the hole.
2. The sandbox restores the **real** `Function.prototype.constructor` in a `finally` block as soon as the first evaluation returns. Anything scheduled to run slightly later — via the editor's own `setTimeout` wrapper — executes *after* restoration, so a delayed named callback can use its own `.constructor` to rebuild `Function('return globalThis')`, recover the real browser global, and touch the editor DOM.

That second point is the whole finding: the sandbox is correct only for the synchronous portion of the macro, and it hands back the real constructor before the deferred code runs.

## the bug

The nested custom-function path, simplified — a named callback is scheduled, and by the time it fires the real `Function` constructor is back:

```javascript
registerCustomFunction(function SAFE(){ return 7; });
setTimeout(function delayed(){
  // real constructor already restored in the evaluator's finally block
  delayed.constructor('return globalThis')()      // → real window
         .document.documentElement
         .setAttribute('data-proof', '<nonce>');   // reaches editor DOM
}, 0);
```

No `autostart` key, no formula, no outer macro — it runs on open.

## proof of concept (redacted)

- A created an `.xlsx` whose embedded script project contained a nested custom function (the `setTimeout` escape above), the payload setting a fixed nonce attribute and making **no** network request.
- A shared it **read-only** with B (`can_read:true`, `can_write:false`).
- B opened it in the integrated editor. The nonce attribute appeared on the editor document with **zero** dialogs and **zero** macro-permission prompts.

```
recipient B (read-only) opens the shared spreadsheet
  → custom function evaluates during init
  → deferred callback escapes the sandbox
  → data-proof=<nonce> set on the editor DOM     (no prompt shown)
```

A second, independent run reproduced the identical result, with all 146 observed requests coming from my own test accounts. Afterwards the markers were removed, sharing revoked, files and folders deleted, post-delete checks returned `404`, and the parent-directory baseline restored.

## impact

- Promptless script execution in another user's authenticated editor session, triggered just by opening a shared file.
- Read-only sharing is enough — the attacker never needs write access to the victim's document.
- In an editor session, script execution means access to document content and the session's authority.

## the fix

Submitted with the redacted generator, the controlled A→B evidence and the sandbox-escape analysis, noting specifically that disabling the autostart callback alone does **not** fix it because the custom-function loader ignores that setting. The correct fix is to keep the real `Function` constructor out of reach for the entire macro lifetime (including deferred callbacks) and to run custom functions through the same gate as autostart macros.

> **status:** reported through the program and fixed.

## takeaways

A sandbox that's only correct for the synchronous part of a script isn't a sandbox. The moment you restore a dangerous primitive in a `finally` block, every `setTimeout` the sandboxed code scheduled becomes an escape hatch. And "we disabled autostart macros" is not the same as "no attacker code runs on open" when a second, quieter evaluation path exists that never checks the flag.
