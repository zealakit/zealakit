---
name: tanstack-charts
description: Lightweight, type-safe, design-system-friendly charts with opt-in Canvas 2D rendering. Enforces strict wrapper encapsulation, UI-kit routing checks, and SSR/client boundaries.
---

# TanStack Charts Guardrails

Use `@tanstack/charts` as the default for lightweight, type-safe, design-system-friendly charts (with opt-in Canvas 2D rendering via `@tanstack/charts/*/canvas` for high-density datasets). Data tables remain exclusively in `@zealakit/datagrid`.

## UI-Kit Routing Check

- If the project already uses `shadcn-ui`, `shadcn-vue`, `antd`, `mui`, or `nuxt-ui`, prefer their official/native chart solutions first to preserve theme consistency and avoid duplicate dependencies.
- Use `@tanstack/charts` when you need cross-framework consistency (React/Vue/Svelte), use a headless/custom UI system (`zealakit-headless-kit` or `Zealestial UI` `--zl-*`), or need opt-in Canvas 2D density.

## Strict Encapsulation & File Placement

- **Component encapsulation:** Pages, routes, and feature modules MUST import only from `<srcDir>/components/charts/*` (such as `chart-frame`) and MUST NEVER import `@tanstack/charts` directly.
- **Hooks / composables placement:** Place shared/reusable hooks in `<srcDir>/hooks/` (or `<srcDir>/composables/` on Vue/Nuxt/Svelte; strict `kebab-case`, `type`-only). Place chart-specific hooks inside `<srcDir>/components/charts/**` and expose them through those component modules.
- **Functions placement:** Place shared pure helpers in `<srcDir>/lib/utils/` (`kebab-case`, `type`-only, re-exported via `<srcDir>/lib/utils/index.ts` and imported via `@/lib/utils`, `$lib/utils`, or `~/lib/utils` — never top-level `<srcDir>/utils/`). Keep single-use or chart-specific transformations local to that chart component.

## Styling & SSR Boundaries

- **Theme tokens:** Style charts using CSS custom properties bridged from `Zealestial UI` (`--zl-*`) or `zealakit-headless-kit` (`--zk-*`) rather than hardcoding hex palettes.
- **Next.js 16:** Keep wrappers in `src/components/charts/` (never `src/app/_components/`) with `"use client";` at line 1.
- **Nuxt 4 (`app/`):** Wrap `<Chart>` in `<ClientOnly>` (or `.client.vue`).
- **Astro:** Mount React chart wrappers in `.astro` pages using `client:only="react"` (or `client:visible` for below-the-fold SVG charts).
- **Svelte 5:** Use runes (`$props()`, `$state.raw()` for large datasets).
