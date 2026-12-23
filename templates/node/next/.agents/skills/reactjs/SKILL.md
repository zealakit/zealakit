---
name: reactjs
description: >-
  Business-first React + Next.js UI and boundary patterns for this App Router
  template. Use when designing or refactoring pages, components, server/client
  boundaries, or data flows — without locking into version-specific syntax.
---

# React + Next.js (Business- & Pattern-First)

Prioritize **business intent, clear server/client boundaries, and durable UI patterns** over framework plumbing. Follow [project-structure](../project-structure/SKILL.md) for where files live.

## Inspect first

Before writing code, inspect:
- `package.json`, `next.config.*`, `tsconfig.json`, and `src/proxy.ts` for the installed React/Next.js versions, compiler/bundler settings, and middleware/proxy rules.
- Existing route groups under `src/app/[locale]/` and `src/app/api/` to match the project's live idioms and installed recipes.

## Naming

| What | Case | Example |
| --- | --- | --- |
| Folders / source files | `kebab-case` | `product-card/index.tsx`, `use-product.ts` |
| Component / type identifiers | `PascalCase` | `ProductCard`, `ProductSummary` |
| Hooks / functions | `camelCase` | `useProduct` |

**Exceptions:** Next.js route-convention filenames (`page`, `layout`, `loading`, `route`, …) and tooling configs. Prefer `type` aliases over `interface` (except declaration merging).

## Business & architecture patterns

1. **Business logic outside UI components:** Keep domain calculations, validation rules, and data access in `src/lib/` (or per-page `_views/<surface>/<page>/_handlers/` for view models), not inside presentational JSX.
2. **Server-first by default:** Render static and server-resolved UI on the server; cross into client components only where genuine browser interactivity, browser APIs, or client-only libraries are needed.
3. **Thin transport edges:** Route files (`page.tsx`, `app/api/*/route.ts`) and server mutations are thin boundaries—validate input, authenticate/authorize before mutating, and delegate business rules and persistence to `src/lib/`.
4. **Minimal boundary payloads:** Pass only the serializable data a client boundary actually needs—never ship secrets, privileged env vars, or oversized server trees to the client.
5. **UI primitive boundary:** When a UI recipe is installed, import design-system primitives from `@/components/ui` rather than coupling feature screens directly to vendor UI packages.

## Performance priorities (highest first)

1. **Eliminate request waterfalls** — run independent async work concurrently; check cheap guards before expensive I/O.
2. **Protect client bundle size** — lazy-load heavy interactive widgets; avoid pulling large libraries into the critical path.
3. **Keep state minimal & derived** — derive values during render instead of syncing duplicate state; keep side effects in event handlers; avoid defining components inside components; avoid premature memoization boilerplate.
4. **Lists & hydration** — keep list keys stable, virtualize very large lists, and fix real hydration mismatches at the source.

## File-size budget

Target `<= 350` SLOC per component (`700` hard ceiling in `zealakit check --strict`). When growing past ~300 SLOC, split into `index.tsx` (orchestrator), sibling sub-components, `hooks/use-*.ts`, `*.types.ts`, and static `*.data.ts` (see [solid](../solid/SKILL.md)).

## Anti-patterns

- Making every page or layout a client component by default
- Putting DB/ORM queries or multi-step business logic inside route handlers or presentational templates
- Sequential awaits for independent requests
- Wrapping the entire app in heavy client providers unnecessarily
- Introducing a Pages Router (`src/pages/`) tree in this App Router template

## Related

- Folder layout & server/client file split → [project-structure](../project-structure/SKILL.md)
- Micro-design & boundaries → [solid](../solid/SKILL.md), [clean-architecture](../clean-architecture/SKILL.md)
