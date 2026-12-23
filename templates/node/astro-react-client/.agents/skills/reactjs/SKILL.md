---
name: reactjs
description: >-
  Business-first React island patterns inside this Astro app. Use when adding
  or refactoring interactive React widgets — keeping business logic pure and
  islands small and decoupled.
---

# React Islands in Astro (Business- & Pattern-First)

React is used **only for interactive islands** in this Astro project. Everything static stays in Astro per [astro](../astro/SKILL.md).

## Inspect first

Before writing code, inspect `package.json`, `astro.config.mjs`, and existing islands under `src/components/` to match the installed React version and any installed UI/store/form recipes.

## Core principles

1. **Pure logic outside islands:** Keep business rules, formatting, validation schemas, and remote API calls in `src/lib/`—islands should stay thin interactive wrappers.
2. **Small, serializable boundaries:** Pass only minimal serializable props from `.astro` pages into an island; never import server-only modules or secrets into client island bundles.
3. **Minimal state:** Keep widget state local by default; use a shared client store (e.g., from an installed store recipe under `src/stores/`) only when multiple islands genuinely need synchronized state.
4. **UI primitives & accessibility:** Import design-system primitives from `@/components/ui` when a UI recipe is installed; keep interactive controls accessible (semantic buttons, labels, keyboard support).
5. **Conventions:** Place islands at `src/components/<name>/index.tsx` (`kebab-case` folders, `PascalCase` exports) and prefer `type` aliases over `interface`.
6. **File-size budget:** Target `<= 350` SLOC per island (`700` hard ceiling in `zealakit check --strict`). Split growing islands into `index.tsx`, sibling sub-components, `hooks/use-*.ts`, `*.types.ts`, and static `*.data.ts` (see [solid](../solid/SKILL.md)).

## Related

- Astro rendering & hydration → [astro](../astro/SKILL.md)
- Folder roles → [project-structure](../project-structure/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md) and [project-structure](../project-structure/SKILL.md)
