---
name: svelte
description: >-
  Business-first UI and SvelteKit component patterns for this SPA template. Use
  when building or refactoring features, state, navigation, i18n, or UI
  components — without locking into version-specific syntax.
---

# Svelte + SvelteKit (Business- & Pattern-First)

Focus on **feature intent, clear boundaries, and durable UI patterns**. Let the repository's manifest and existing modules determine exact Svelte/SvelteKit syntax for the installed version.

## Inspect first

Before writing code, inspect:
- `package.json`, `svelte.config.js`, `vite.config.ts`, and `tsconfig.json` for installed Svelte/SvelteKit versions and compiler settings.
- Existing feature modules under `src/features/`, route files under `src/routes/`, `src/configs/routes.ts`, and `src/configs/i18n.svelte.ts` to match current idioms.

## Core principles

1. **Business logic outside templates:** Keep domain calculations, validation schemas, and remote API calls in pure TypeScript modules (`src/lib/`, `src/features/<feature>/`) and composables rather than inside `.svelte` templates.
2. **Thin routes, feature-owned screens:** Route entrypoints under `src/routes/` compose layout and feature screens—never embed feature business logic or direct API calls in route files.
3. **Minimal, explicit state:** Keep local UI state close to the component; derive computed values instead of synchronizing duplicate state; elevate to `src/stores/` only when state is genuinely shared across routes or features.
4. **Composition & narrow props:** Pass small, focused props typed with `type` aliases (prefer `type` over `interface` unless declaration merging is required). Compose reusable chrome via slots/children rather than prop-flag explosion.
5. **Typed routes & i18n:** Source route paths from `src/configs/routes.ts` and user-facing copy from `src/assets/locales/` through the project's i18n module—never hardcode magic URLs or untranslated UI copy.
6. **UI primitives & styling:** Import design-system primitives from `src/components/ui/` when a UI recipe is installed; keep styling aligned with `src/styles/globals.css` and stable list keys for rendered collections.
7. **File-size budget:** Target `<= 350` SLOC per `.svelte` component (`<style>` blocks and comments excluded; `700` hard ceiling in `zealakit check --strict`). Split growing components into child components, rune modules (`*.svelte.ts`), and `*.data.ts` (see [solid](../solid/SKILL.md)).

## Anti-patterns

- Mixing HTTP calls, business rules, and markup in a single fat `.svelte` component.
- Duplicating derived values in mutable state or triggering side effects to mirror props.
- Cross-feature component imports (promote truly shared widgets to `src/components/`).
- Creating server-only route endpoints in this static SPA template unless the user explicitly changes the adapter.

## Related

- Folder roles & placement → [project-structure](../project-structure/SKILL.md)
- Micro-design → [solid](../solid/SKILL.md)
- Layer boundaries → [project-structure](../project-structure/SKILL.md)
