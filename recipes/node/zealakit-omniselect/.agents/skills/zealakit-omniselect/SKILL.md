---
name: zealakit-omniselect
description: Use @zealakit/omniselect and its framework adapter with separate ./native (NativeSelect) and ./select (Select) entrypoints.
---

# Zealakit Omniselect

## Separate Entrypoints

- **`./native` (`NativeSelect`):** Semantic `<select>` with object values (`itemToKey`), native form/reset support, and **zero floating/positioning code** in the bundle. Prefer `./native` for simple dropdowns.
- **`./select` (`Select`):** WAI-ARIA combobox, inline or popover search, single/multi-select, async pagination (`LoadMore`), hidden `<select>` for `FormData`, and Vietnamese diacritic-insensitive typeahead.
- `.` re-exports both for convenience; prefer `./native` or `./select` explicitly to keep bundles lean.

## Integration Boundaries

- **Decoupled from `@zealakit/overlay`:** Floating positioning and layer dismissal run directly on `@zealakit/ui-engine`.
- **Inside Modal Dialogs:** Pass `portal={false}` (or portal into the dialog content) when rendering `Select` inside a modal `@zealakit/overlay` Dialog, because modals mark other `document.body` children inert.
- Ships zero CSS—style via `data-*` attributes and `--omniselect-anchor-width` / `--omniselect-available-height`.
