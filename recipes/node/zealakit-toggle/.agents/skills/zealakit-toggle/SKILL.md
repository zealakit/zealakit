---
name: zealakit-toggle
description: Use @zealakit/toggle and its framework adapter for accessible Switch, ToggleButton, and ToggleGroup primitives.
---

# Zealakit Toggle

## Capabilities & Styling Rules

- Provides headless `Switch` (+ `SwitchThumb`), `ToggleButton`, and `ToggleGroup` (+ `ToggleGroupItem`) primitives with accessible `role="switch"` / `aria-pressed` / roving keyboard navigation and `data-state="on" | "off"` / `data-disabled` attributes.
- Wrap raw `@zealakit/toggle-*` primitives inside `components/ui/` (`switch`, `toggle-button`) rather than importing `@zealakit/toggle-*` directly across feature screens.
