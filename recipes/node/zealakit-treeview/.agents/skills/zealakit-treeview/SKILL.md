---
name: zealakit-treeview
description: Use @zealakit/treeview and its framework adapter for accessible trees with selection, tri-state check, rename, filter, DnD, and virtualization.
---

# Zealakit TreeView

## Capabilities & Required DOM/CSS Contract

- Headless tree primitive (`.` only) supporting single/multi selection, tri-state checkboxes, lazy loading, inline rename, filtering, pointer DnD, RTL, and virtualization.
- **Required layout contract (zero CSS shipped):** Every `[role="treeitem"][data-slot="tree-item"]` must contain `[data-slot="tree-item-row"]` with `[role="group"][data-slot="tree-group"]` as its **sibling** (not child).
- Apply `display: block` on `[data-slot="tree-item"]` and `display: flex` on `[data-slot="tree-item-row"]` in vertical mode (never `display: flex` directly on `tree-item` vertically). Indent via `--tree-level`.
