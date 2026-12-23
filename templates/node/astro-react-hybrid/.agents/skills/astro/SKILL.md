---
name: astro
description: >-
  Business-first Astro architecture patterns for this hybrid SSR/static
  template: static-first pages, thin server endpoints/actions/middleware,
  intentional islands, and i18n boundaries.
---

# Astro (Hybrid — Business- & Pattern-First)

Keep business logic and persistence in `src/lib/`, render static HTML by default, opt into server rendering only where per-request data is required, and keep server entrypoints thin.

## Inspect first

Before writing code, inspect:
- `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/content.config.ts`, and `src/middleware.ts` for the installed Astro version, server adapter, session/auth setup, and content configuration.
- Existing pages under `src/pages/<locale>/`, API routes (`src/pages/api/`), actions (`src/actions/`), and layouts under `src/layouts/<name>-layout/index.astro` to match live idioms.

## Core principles

1. **Static-first, SSR when needed:** Default to static pages for public/marketing/content routes; use on-demand server rendering, deferred server islands, or actions only for per-request, authenticated, or dynamic data.
2. **Thin server boundaries:** `src/pages/api/*`, `src/actions/*`, `src/middleware.ts`, and `.astro` frontmatter are transport edges—validate input, authenticate/authorize at the edge, and delegate business rules and DB/ORM calls to `src/lib/`.
3. **Intentional client hydration:** Keep interactive React islands small and focused; choose the laziest hydration strategy appropriate for the interaction and never leak server-only modules or secrets into client islands.
4. **Locale-aware routing & copy:** Keep localized pages under `src/pages/<locale>/`, build links through the project's i18n helpers, and keep `src/i18n/locales/<locale>/` keys aligned across languages.
5. **Layout hierarchy:** Compose pages with the matching area layout under `src/layouts/<name>-layout/index.astro` (`site-layout`, `entry-layout`, `console-layout`, built on `base-layout`). Keep layouts pure chrome.
6. **TypeScript conventions:** Prefer `type` aliases over `interface` (except ambient declaration merging) and `kebab-case` folders/files.
7. **File-size budget:** Target `<= 350` SLOC per `.astro` component/page (`<style>` blocks and comments excluded; `700` hard ceiling in `zealakit check --strict`). Extract data loading to `src/lib/` and repeating markup into child components (see [solid](../solid/SKILL.md)).

## Related

- Folder roles & placement → [project-structure](../project-structure/SKILL.md)
- React islands → [reactjs](../reactjs/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md), [clean-architecture](../clean-architecture/SKILL.md)
