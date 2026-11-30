---
title: a shared ebook ran javascript with the recipient's cloud-drive authority
target: a european cloud & productivity suite (via a public bug-bounty program)
class: cross-user stored xss
severity: high
status: patched
date: 2026-10-11
summary: A crafted EPUB kept an external script reference through the drive's ebook preview and ran it in the recipient's top-level drive page — chaining a public share, a permissive content host and a sandboxed iframe. Confirmed, accepted, and since fixed.
rank: 2
draft: false
---

> Reported under coordinated disclosure; provider and product hostnames redacted. CVSS 3.1 **8.7** (`AV:N/AC:L/PR:L/UI:R/S:C/C:H/I:H/A:N`). **Fixed and accepted** — the live fix now blocks every demonstrated variant.

## tl;dr

The cloud drive previews EPUB (and AZW3) ebooks with an open-source ebook reader that kept an **external** `<script src>` from the ebook's spine document and serialised it into a blob-backed iframe. Inline script was blocked by a nonce policy — but the parent page's CSP still allowed external scripts from the provider's own user-content host, and any user could publish exact `.js` bytes there through a normal public share. So an ordinary user could share a crafted ebook and run attacker JavaScript in a *different* user's top-level drive page. I proved the full chain with two controlled accounts, bounded the impact carefully, and the provider has since fixed it.

## how i analysed it

This one was interesting because no single component was obviously broken — it was a composition of three reasonable-looking behaviours:

1. **The reader preserved external scripts.** The ebook preview kept an external `<script src>` from the spine document instead of stripping it, and rendered into an iframe with `sandbox="allow-same-origin allow-scripts"`.
2. **Inline was blocked, external wasn't.** The page's nonce policy stopped inline script, which makes the reader *look* safe — but the parent CSP permitted external scripts from the provider's user-content host.
3. **Anyone could host script bytes on that host.** A normal public share served exact `.js` bytes from a subdomain of `<user-content-host>` with `Content-Type: application/javascript`, so the "trusted" script host was in fact attacker-writable.

Each piece is defensible alone; together they form a cross-user script-execution chain. The analysis was proving that the allowed external host and the user-controlled upload host were effectively the same trust boundary.

## the bug

The reader keeps an external script reference that the parent CSP is willing to load, and the script's bytes come from a share any user can create:

```
EPUB spine XHTML:  <script src="https://<user-content-host>/<public-share>.js"></script>
          ↓ preserved by the ebook preview into a sandboxed, same-origin iframe
parent CSP:        script-src … *.<user-content-host>   ← allows it
that host:         serves attacker-uploaded .js as application/javascript (public share)
          ⇒ attacker JS runs in the recipient's top-level drive document
```

## proof of concept (redacted)

- A uploaded a marker-only `.js` to a public share, and a valid EPUB whose spine referenced that share URL.
- A shared the EPUB with B. When B opened the ordinary shared-EPUB preview, the external script executed in B's **top-level** drive document.
- A deliberately bounded impact proof then made exactly **one** credentialed `GET` for a disposable private object owned only by B and reduced the response to a boolean equality marker; the logged-out control did not match — demonstrating the script ran with B's authority without exfiltrating anything.

```
B opens the shared EPUB preview
  → reader keeps the external <script src> → CSP allows the user-content host
  → attacker JS runs in B's top-level drive page (B's session authority)
```

The same root cause was live for `.azw3`, and it further composed through the suite's cross-product frame bridge (the promoted script completed the bridge handshake and dispatched an attacker-chosen event on B's top-level suite document) — all with inert DOM markers only, no navigation, data access, or state change. Both shares were revoked and verified inaccessible, both files deleted and verified absent.

## impact

- Attacker JavaScript ran in a *different* user's top-level drive page, with that user's session authority, just from opening a shared ebook preview.
- Any ordinary account could stage it: one public share for the script bytes, one shared EPUB to deliver it.
- The same root cause reached `.azw3` previews and the suite's cross-product frame bridge, so the blast radius went beyond a single preview.

## the fix

The provider fixed it: controlled fix-verification found **zero** execution across the external-script, SVG, event-handler and inline-script variants. The current drive CSP excludes the uploaded-content download host from `script-src` and blocks inline execution, which closes every path I demonstrated. The finding was accepted.

> **status:** fixed and accepted.

## takeaways

The most interesting bugs are often compositions, not single flaws: a reader that keeps external scripts, a CSP that trusts a host, and a share feature that lets anyone write to that host were each defensible in isolation and dangerous together. When you allow an external script host, remember that a user-content/upload host on the same domain is *attacker-writable* — it doesn't belong in `script-src`. The fix proved the point by removing exactly that host.
