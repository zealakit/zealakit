---
name: vuejs
description: >-
  Business-first Vue + Vite UI and composable patterns for this SPA template.
  Use when building or refactoring screens, composables, or components —
  without locking into version-specific syntax.
---

# Vue + Vite (Business- & Pattern-First)

Prioritize **business intent, clean separation between UI and data/domain logic, and durable composition patterns**. Follow [project-structure](../project-structure/SKILL.md) for where files live.

## Inspect first

Before writing code, inspect:
- `package.json`, `vite.config.ts`, and `tsconfig.json` for installed Vue, Vue Router, and recipe versions.
- Existing feature modules under `src/app/features/`, router files under `src/app/router/*.ts`, and `src/lib/` (when present) to match live conventions.

## Business & architecture patterns

1. **Business logic outside SFC templates:** Keep domain calculations, validation schemas, and HTTP calls in pure TypeScript modules (`src/lib/`) and feature composables (`features/<feature>/composables/use-*.ts`); keep `.vue` screens thin and declarative.
2. **Lean router & lazy routes:** Keep route tables under `src/app/router/*.ts` thin and lazy-load feature screen modules using `CONSTANTS.ROUTES`.
3. **Minimal, explicit state:** Keep local UI state local; derive computed values instead of mirroring state in watchers; use shared stores (`src/stores/`) only for genuinely cross-feature client state, never as a duplicate server cache.
4. **Composition & narrow props:** Pass small, focused props typed with `type` aliases (prefer `type` over `interface` unless declaration merging is required). Use scoped composition rather than deep prop-drilling or global event buses.
5. **UI primitive boundary:** Import design-system primitives from `@/components/ui` when a UI kit recipe is installed; keep controls accessible and list keys stable.
6. **File-size budget:** Target `<= 350` SLOC per `.vue` SFC (`<style>` blocks and comments excluded; `700` hard ceiling in `zealakit check --strict`). Split growing screens into child components, composables (`use-*.ts`), and `*.data.ts` (see [solid](../solid/SKILL.md)).

## Related

- Folder roles & placement → [project-structure](../project-structure/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md) and [project-structure](../project-structure/SKILL.md)
