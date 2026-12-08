---
name: zealakit-overlay
description: Use @zealakit/overlay and its framework adapter for headless Popover, Tooltip, Dialog, and ContextMenu primitives.
---

# Zealakit Overlay

## Capabilities & Scope

- Exports `Popover`, `Tooltip`, `Dialog`, and `ContextMenu` from `.` on top of `@zealakit/ui-engine` (shared layer stack, focus trap, scroll lock).
- Explicitly excludes `Select`, `Combobox`, `DatePicker`, and `Command` (use `zealakit-omniselect` or `zealakit-chrono` for those).

## Framework & Styling Rules

- **Next.js App Router:** React entries include `"use client"`; render inside a Client Component boundary.
- **Nuxt & SvelteKit:** SSR-safe out of the box (`<ClientOnly>` is not needed). In Vue/Svelte, the controller owns the `hidden` attribute—never bind `hidden` manually on overlay content.
- **React-only ContextMenu extras:** Submenus, checkbox items, and radio items are currently React-adapter features.
- Ships zero CSS—style via `data-state` (`open`/`closed`), `data-side`, `data-align`, `data-animating`, and `--overlay-arrow-*` variables.
