---
name: astro
description: >-
  Business-first Astro architecture patterns for this static/client template:
  static-first rendering, intentional islands, i18n, and content boundaries.
  Use when adding pages, layouts, content collections, or interactive islands.
---

# Astro (Static / Client — Business- & Pattern-First)

Keep business logic and data shaping in pure TypeScript modules (`src/lib/`), ship zero client JavaScript by default, and hydrate interactive islands only where user interaction requires it.

## Inspect first

Before writing code, inspect:
- `package.json`, `astro.config.mjs`, `tsconfig.json`, and `src/content.config.ts` for the installed Astro version, integrations, and i18n/content configuration.
- Existing pages under `src/pages/<locale>/`, layouts under `src/layouts/<name>-layout/index.astro`, and `src/i18n/` to match the project's live conventions.

## Core principles

1. **Static HTML first:** Render content, navigation, and layouts as server/build-time Astro components by default. Add a client island only when genuine browser interactivity is required.
2. **Intentional hydration:** Choose the laziest hydration strategy that fits the widget's UX (immediate only for above-the-fold critical controls; viewport/idle for below-the-fold widgets; client-only only for browser-only libraries).
3. **Business logic & data outside `.astro` frontmatter:** Keep data loading, content transformations, and remote calls in `src/lib/` (e.g., `src/lib/articles/`, `src/lib/apis/`). Pages and layouts stay thin—fetch/load via `src/lib/` and render.
4. **Locale-aware routing & copy:** Keep localized pages under `src/pages/<locale>/`, build links through the project's i18n helpers, and store UI copy in `src/i18n/locales/<locale>/` (same keys across all locales).
5. **Layout hierarchy:** Compose pages with the matching area layout under `src/layouts/<name>-layout/index.astro` (`site-layout`, `entry-layout`, `console-layout`, all built on `base-layout`). Keep layouts pure chrome—no feature business logic.
6. **TypeScript conventions:** Prefer `type` aliases over `interface` (except ambient declaration merging) and `kebab-case` folders/files.
7. **File-size budget:** Target `<= 350` SLOC per `.astro` component/page (`<style>` blocks and comments excluded; `700` hard ceiling in `zealakit check --strict`). Extract data loading to `src/lib/` and repeating markup into child components (see [solid](../solid/SKILL.md)).

## Related

- Folder roles & placement → [project-structure](../project-structure/SKILL.md)
- React islands → [reactjs](../reactjs/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md) and [project-structure](../project-structure/SKILL.md)
