---
name: reactjs
description: >-
  Business-first React + Vite UI and state-boundary patterns for this SPA
  template. Use when building or refactoring screens, hooks, or components —
  without locking into version-specific syntax.
---

# React + Vite (Business- & Pattern-First)

Prioritize **business intent, clean separation between UI and data/domain logic, and durable patterns**. Follow [project-structure](../project-structure/SKILL.md) for where files live.

## Inspect first

Before writing code, inspect:
- `package.json`, `vite.config.ts`, and `tsconfig.json` for installed React, Router, and recipe versions.
- Existing features under `src/app/features/`, `src/app/router/`, and `src/lib/` (when present) to match live conventions.

## Naming

| What | Case | Example |
| --- | --- | --- |
| Folders / source files | `kebab-case` | `product-card/index.tsx`, `use-product.ts` |
| Component / type identifiers | `PascalCase` | `ProductCard`, `ProductItem` |
| Hooks / functions | `camelCase` | `useProduct` |

Prefer `type` aliases over `interface` (except declaration merging).

## Business & architecture patterns

1. **Business logic & transport outside UI:** Keep domain rules, schemas, and HTTP calls in `src/lib/` and feature hooks/queries—presentational components focus on rendering and user events.
2. **Lean route screens:** Screens under `src/app/features/<feature>/` compose feature hooks and widgets; promote truly cross-feature UI to `src/components/`.
3. **Minimal, colocated state:** Keep local UI state local; derive computed values during render; use shared stores (`src/stores/`) only for genuinely cross-feature client state, never as a mirror of server cache.
4. **UI primitive boundary:** Import primitives from `@/components/ui` when a UI kit recipe is installed; keep controls accessible (semantic elements, labels, keyboard paths).
5. **No client secrets:** Never hardcode secrets or privileged credentials in the client bundle.

## Performance priorities (highest first)

1. **Bundle size** — code-split heavy routes and modals; defer non-critical third-party dependencies.
2. **No async waterfalls** — run independent requests concurrently; short-circuit cheap guards first.
3. **Clean render flow** — derive values during render, put side effects in event handlers, avoid defining components inside components, and avoid premature memoization boilerplate.
4. **Large lists** — use stable keys and virtualize or contain very large collections.

## File-size budget

Target `<= 350` SLOC per component (`700` hard ceiling in `zealakit check --strict`). When growing past ~300 SLOC, split into `index.tsx` (orchestrator), sibling sub-components, `hooks/use-*.ts`, `*.types.ts`, and static `*.data.ts` (see [solid](../solid/SKILL.md)).

## Anti-patterns

- One giant root component or fat screen mixing API calls, validation, and markup
- Eagerly bundling heavy admin/chart/editor stacks on first paint
- Global state or context for values only one subtree needs
- Cross-feature component imports (promote shared widgets to `src/components/`)

## Related

- Folder layout → [project-structure](../project-structure/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md) and [project-structure](../project-structure/SKILL.md)
