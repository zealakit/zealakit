---
name: zealakit-quill
description: Use @zealakit/quill and its framework adapter with direct opt-in plugin-to-core wiring and optional PDF/DataGrid/Media/MDX/Composer plugins.
---

# Zealakit Quill

## Plugin-to-Core Architecture

- Connect plugins directly to `@zealakit/quill` via `createEditor({ plugins: [...] })`—avoid wrapping redundant third-party UI components around editor state.
- Baseline core plugins installed: `paragraph`, `basic-styles`, `heading`, `list`, `link`, `history`, `clipboard`.
- `createEditor()` is DOM-free and SSR-safe; only `editor.mount(el)` touches the DOM.

## Read-Only Rendering (Public Pages / Previews)

- For read-only rendering without an editing surface, use the standalone `zealakit-quill-viewer` recipe (`@zealakit/quill-viewer` + `@zealakit/quill-viewer-{react,vue,svelte}`). It requires **zero** `@zealakit/ui-engine`, `@zealakit/quill`, or `dompurify` dependencies and is SSR-safe.

## Optional Companion Plugins (Add Only When Needed)

- **MDX & AI Composer:** `@zealakit/quill-plugin-mdx` (non-executing bidirectional MDX), `@zealakit/quill-plugin-composer` (compact AI chatbox mode).
- **PDF import/export/embed:** `@zealakit/quill-plugin-pdf` (pairs with `@zealakit/pdf` core).
- **Embedded DataGrid:** `@zealakit/quill-plugin-datagrid` (pairs with `@zealakit/datagrid`).
- **Media:** `@zealakit/quill-plugin-image`, `-video`, `-audio` (optional peers on `@zealakit/media-*`).
- **Structure & UX:** `task-list`, `code-block`, `block-quote`, `horizontal-line`, `alignment`, `indent`, `font`, `remove-format`, `slash-menu`, `merge-field`, `placeholder`, `autolink` (requires `plugin-link`).
- Run `zealakit info --recipe zealakit-quill --include-catalog --json` (or MCP `list_recipes` with `{ recipeId: "zealakit-quill", includeCatalog: true }`) to inspect all 35 `@zealakit/quill*` packages and subpath exports.

## Version & Styling Constraint

- All `@zealakit/quill-{react,vue,svelte,vanilla}` editor adapters require `"@zealakit/ui-engine": "^1.0.0"`.
- Ships zero CSS—style semantic HTML elements (`p`, `h1`–`h6`, `blockquote`, `pre`, `table`) and `[contenteditable]` / `[data-quill-id]` / `[data-empty]`.
