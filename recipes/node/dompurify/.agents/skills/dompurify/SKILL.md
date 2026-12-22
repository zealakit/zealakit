---
name: dompurify
description: Sanitize untrusted HTML with DOMPurify before DOM injection, rich-text preview, or editor paste handling.
---

# DOMPurify HTML Sanitization

- Always pass untrusted HTML, markdown-rendered HTML, or rich-text preview strings through `sanitizeHtml(...)` from `src/lib/sanitize` before passing to `dangerouslySetInnerHTML`, `v-html`, `{@html}`, `innerHTML`, or rich-text editor injection.
- Never bypass `sanitizeHtml` with `RETURN_TRUSTED_TYPE: false` or re-enable `<script>`, `<style>`, `<iframe>`, `object`, `embed`, or inline `on*` handlers.
- In SSR / Node environments without a DOM, `sanitizeHtml` falls back to conservative HTML escaping rather than emitting raw markup.
- On hybrid SSR frameworks (Next.js, Nuxt, SvelteKit, Astro), render `sanitizeHtml` output client-only (or swap in `isomorphic-dompurify`) to avoid SSR/client hydration mismatches.
