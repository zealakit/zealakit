---
name: unovis
description: Specialized data visualizations (XY, Donut, Sankey, Chord, TopoJSON Maps, Network Graphs) via Unovis (Apache-2.0). Enforces strict wrapper encapsulation, UI-kit routing checks, and SSR/client boundaries.
---

# Unovis Guardrails

Use `@unovis/ts` + `@unovis/{react,vue,svelte}` (Apache-2.0 licensed; `^1.8.0` for Svelte 5 runes support) for specialized out-of-the-box visuals (XY, Donut, Sankey, Chord, TopoJSON Maps, and basic network graphs) themed via `--vis-*` CSS variables. Data tables remain exclusively in `@zealakit/datagrid`.

## UI-Kit Routing Check

- **`shadcn-vue` projects:** `shadcn-vue`'s official chart registry already wraps `@unovis/vue` with your theme tokens. Prefer `shadcn-vue` chart registry components for standard XY/Donut charts, and use standalone Unovis wrappers only for specialized visuals outside that registry (Sankey, Chord, TopoJSON Maps, Network Graphs).
- **`shadcn-ui`, `antd`, `mui`, `nuxt-ui` projects:** Prefer their official/native chart solutions first to preserve theme consistency and avoid duplicate visualization engines; use Unovis only when cross-framework consistency, headless/custom UI (`zealakit-headless-kit` or `Zealestial UI` `--zl-*`), or specialized visuals exceed native capabilities.

## Strict Encapsulation & File Placement

- **Component encapsulation:** Pages, routes, and feature modules MUST import only from `<srcDir>/components/charts/*` (`unovis-chart` for XY/categorical/donut plots) or `<srcDir>/components/diagrams/*` / `graphs/*` (`unovis-diagram` for Sankey, Chord, TopoJSON Maps, Network Graphs) and MUST NEVER import `@unovis/ts`, `@unovis/react`, `@unovis/vue`, or `@unovis/svelte` directly.
- **Hooks / composables placement:** Place shared/reusable hooks in `<srcDir>/hooks/` (or `<srcDir>/composables/` on Vue/Nuxt/Svelte; strict `kebab-case`, `type`-only). Place chart-, diagram-, or graph-specific hooks inside `<srcDir>/components/<charts | diagrams | graphs>/**` and expose them through those component modules.
- **Functions placement:** Place shared pure helpers in `<srcDir>/lib/utils/` (`kebab-case`, `type`-only, re-exported via `<srcDir>/lib/utils/index.ts` and imported via `@/lib/utils`, `$lib/utils`, or `~/lib/utils` — never top-level `<srcDir>/utils/`). Keep single-use or chart/diagram/graph-specific data mappers local to that implementation.

## Theme Tokens & SSR Boundaries

- **Theme bridge:** Override `--vis-*` CSS custom properties on the container using layered fallbacks (`var(--zl-*, var(--zk-*, <fallback>))`).
- **Next.js 16:** Keep wrappers in `src/components/charts/` and `src/components/diagrams/` (never `src/app/_components/`) with `"use client";` at line 1.
- **Nuxt 4 (`app/`):** Wrap Unovis containers in `<ClientOnly>` (or `.client.vue`).
- **Astro:** Mount React wrappers in `.astro` pages using `client:only="react"`.
- **Svelte 5:** Use runes (`$props()`, `$state.raw()` for large series/graph data).
