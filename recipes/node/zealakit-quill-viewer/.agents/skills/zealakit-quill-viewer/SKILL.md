---
name: zealakit-quill-viewer
description: Render serialized Quill documents, Markdown, and safe MDX read-only without installing @zealakit/quill or @zealakit/ui-engine.
---

# Zealakit Quill Viewer

## Read-Only Rendering (No Editor, No `ui-engine`)

- Use `@zealakit/quill-viewer` (plus `@zealakit/quill-viewer-{react,vue,svelte}`) for blogs, docs, CMS public pages, and previews.
- **Do NOT install `@zealakit/quill`, `@zealakit/ui-engine`, or `dompurify`** when you only need read-only rendering—the viewer ships zero runtime dependencies and sanitizes output internally.
- All viewer adapters are SSR-safe (works in Astro static/hybrid, Next.js App Router, Nuxt, Vue, Svelte, and Vanilla DOM).

## Styling & Optional Syntax Highlighting

- Import optional base styles from `@zealakit/quill-viewer/styles.css` (marked as `sideEffects`).
- Install `shiki` (`^4.6.0`) only if you want syntax-highlighted code blocks; it is an optional peer dependency.

## When You Need Editing Instead

- Add `zealakit-quill` when users must edit documents (`zealakit-quill-viewer` and `zealakit-quill` can coexist cleanly in the same app, e.g., admin editor + public viewer).
