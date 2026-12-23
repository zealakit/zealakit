---
name: nuxt
description: >-
  Business-first Nuxt app and Nitro server patterns for this project: app/
  layout, thin pages and server/api routes, composables, i18n, and runtime
  boundaries — without locking into version-specific syntax.
---

# Nuxt (Business- & Pattern-First)

Prioritize **business intent, thin pages/handlers, and clear client/server boundaries**. Let the repository's manifest and configs determine exact Nuxt/Nitro APIs for the installed version.

## Inspect first

Before writing code, inspect:
- `package.json`, `nuxt.config.ts`, and `tsconfig.json` for the installed Nuxt, Vue, and module versions (such as i18n or UI recipes).
- Existing files under `app/`, `server/api/`, and `i18n/locales/` to match live project conventions.

## Layout & boundary principles

1. **Preserve the native layout:** Client code lives under `app/` (`pages/`, `layouts/`, `components/`, `composables/`, plus recipe folders `lib/`, `stores/`). Server endpoints live under `server/`. Locale JSON lives under `i18n/locales/`. Never invent a top-level `src/` tree.
2. **Business logic outside pages & layouts:** Keep layouts pure chrome. Put reusable client logic and API orchestration in `app/composables/` and `app/lib/`; keep pages thin.
3. **Thin server routes:** Endpoints under `server/api/` validate input, verify auth at the edge, and delegate business rules and persistence to `server/utils/` (or dedicated service modules). Never leak secrets or server-only modules into `app/`.
4. **Locale-aware navigation & copy:** Keep UI copy in `i18n/locales/<lang>/` (matching keys across all languages) and build locale-aware links through the project's i18n helpers rather than hardcoding locale prefixes.
5. **UI primitives & TypeScript:** Import UI primitives from `@/components/ui` (or Nuxt auto-imports) when a UI recipe is installed; prefer `type` aliases over `interface` (except declaration merging) and `kebab-case` filenames.
6. **File-size budget:** Target `<= 350` SLOC per `.vue` SFC/page (`<style>` blocks and comments excluded; `700` hard ceiling in `zealakit check --strict`). Split growing pages into child components, `app/composables/`, and `*.data.ts` (see [solid](../solid/SKILL.md)).

## Related

- Folder roles & anti-patterns → [project-structure](../project-structure/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md), [clean-architecture](../clean-architecture/SKILL.md)
