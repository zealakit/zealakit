---
name: zealakit-quill
description: Use @zealakit/quill and its framework adapter with direct opt-in plugin-to-core wiring and optional PDF/DataGrid/Media plugins.
---

# Zealakit Quill

## Plugin-to-Core Architecture

- Connect plugins directly to `@zealakit/quill` via `createEditor({ plugins: [...] })`—avoid wrapping redundant third-party UI components around editor state.
- Baseline core plugins installed: `paragraph`, `basic-styles`, `heading`, `list`, `link`, `history`, `clipboard`.
- `createEditor()` is DOM-free and SSR-safe; only `editor.mount(el)` touches the DOM.

## Optional Companion Plugins (Add Only When Needed)

- **PDF import/export/embed:** `@zealakit/quill-plugin-pdf` (pairs with `@zealakit/pdf` core).
- **Embedded DataGrid:** `@zealakit/quill-plugin-datagrid` (pairs with `@zealakit/datagrid`).
- **Media:** `@zealakit/quill-plugin-image`, `-video`, `-audio` (optional peers on `@zealakit/media-*`).
- **Structure & UX:** `task-list`, `code-block`, `block-quote`, `horizontal-line`, `alignment`, `indent`, `font`, `slash-menu`, `merge-field`, `placeholder`, `autolink` (requires `plugin-link`).

## Version & Styling Constraint

- All `@zealakit/quill-{react,vue,svelte,vanilla}` adapters require `@zealakit/ui-engine` pinned to exact `"1.0.0-beta.2"` (`@zealakit/ui-engine/internal`).
- Ships zero CSS—style semantic HTML elements (`p`, `h1`–`h6`, `blockquote`, `pre`, `table`) and `[contenteditable]` / `[data-quill-id]` / `[data-empty]`.
