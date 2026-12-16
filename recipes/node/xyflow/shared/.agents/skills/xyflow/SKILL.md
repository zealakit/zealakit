---
name: xyflow
description: Interactive node-based graphs, workflows, ERDs, and state machines with xyflow. Enforces strict wrapper encapsulation, memoized/isolated node state, off-render-loop layouts, and SSR/client boundaries.
---

# xyflow Guardrails

Use `@xyflow/react`, `@xyflow/vue` (v2 unified core — never legacy `@vue-flow/core`), or `@xyflow/svelte` for interactive node graphs, workflow editors, ERDs, and state machines. Data tables remain exclusively in `@zealakit/datagrid`.

## Strict Encapsulation & File Placement

- **Component encapsulation:** Pages, routes, and feature modules MUST import only from `<srcDir>/components/diagrams/*` (such as `flow-canvas`) or `<srcDir>/components/graphs/*` and MUST NEVER import `@xyflow/react`, `@xyflow/vue`, or `@xyflow/svelte` directly.
- **Hooks / composables placement:** Place shared/reusable hooks in `<srcDir>/hooks/` (or `<srcDir>/composables/` on Vue/Nuxt/Svelte; strict `kebab-case`, `type`-only). Place diagram- or graph-specific hooks inside `<srcDir>/components/diagrams/**` (or `graphs/**`) and expose them through those component modules.
- **Functions placement:** Place shared pure helpers in `<srcDir>/lib/utils/` (`kebab-case`, `type`-only, re-exported via `<srcDir>/lib/utils/index.ts` and imported via `@/lib/utils`, `$lib/utils`, or `~/lib/utils` — never top-level `<srcDir>/utils/`). Keep diagram-specific node/edge helpers local to the diagram implementation.
- **Stylesheet encapsulation:** Keep `@xyflow/*/dist/style.css` imported inside `<srcDir>/components/diagrams/flow-canvas.*` rather than modifying global CSS.

## Performance & Render Boundaries

- **Module-scoped node/edge registries:** Define custom `nodeTypes` and `edgeTypes` at module scope (never recreate them inside component render).
- **Isolate node state:**
  - **Vite React / Astro:** Wrap custom nodes in `memo` and keep node data props minimal to prevent full-canvas re-renders during drag, pan, or zoom.
  - **Next.js (`reactCompiler: true`):** Rely on React Compiler while keeping callback/style props stable and keeping custom nodes lightweight.
  - **Vue / Nuxt:** Bind state via `@xyflow/vue` `v-model:nodes` and `v-model:edges` (never legacy `elements`).
  - **Svelte 5:** Store large node/edge arrays in `$state.raw()` to avoid deep proxy overhead during drag, pan, and zoom.
- **Heavy layout off the render loop:** Keep node DOM lightweight. Defer heavy automatic layout (Dagre, ELK, or Rust/WASM layout) to a Web Worker or an explicit user-triggered layout action outside render.

## SSR & Island Boundaries

- **Next.js 16:** Keep wrappers in `src/components/diagrams/` (never `src/app/_components/`) with `"use client";` at line 1.
- **Nuxt 4 (`app/`):** Wrap `<VueFlow>` in `<ClientOnly>` (or `.client.vue`).
- **Astro:** Mount React diagram wrappers in `.astro` pages using `client:only="react"`.
