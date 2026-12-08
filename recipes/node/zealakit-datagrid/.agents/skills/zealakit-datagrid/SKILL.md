---
name: zealakit-datagrid
description: Use @zealakit/datagrid and its framework adapter for headless tabular grids, inline editing, clipboard, undo/redo, and virtualization.
---

# Zealakit DataGrid

## Capabilities & Entrypoints

- `@zealakit/datagrid` exports `.` plus 18 modular subpaths (`./view`, `./selection`, `./editing`, `./history`, `./clipboard`, `./data-source`, etc.). Framework adapters export `.` only.
- Ships **zero CSS**; style via `data-*` attributes and consumer classes. Apply `table-layout: fixed; width: 0; min-width: 100%;` on the grid `<table>` when column resizing is enabled.

## Integration Boundaries

- **Immutable Commits:** Never mutates row arrays; wire `onCellChange` / `onCellsChange` (`onCellsChange` is required for clipboard, history, or fill handle) to application state.
- **Stability:** Memoize `columns`, `features`, and callbacks in React to avoid grid instance churn. Do not combine `grouping` and `tree` simultaneously (`DG0011`).
- **Editor Embedding:** When embedding grids inside rich-text documents alongside `zealakit-quill`, add `@zealakit/quill-plugin-datagrid` rather than wrapping custom grid portals.
