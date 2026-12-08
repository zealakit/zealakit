---
name: zealakit-ui-engine
description: Integrate @zealakit/ui-engine as the single page-wide runtime for layers, focus scopes, positioning, floating, presence, drag, and clipboard across @zealakit/* UI primitives.
---

# Zealakit UI Engine

## Purpose & Scope

- `@zealakit/ui-engine` provides shared page-wide coordination (`globalThis` `Symbol.for` registry) for layer stacks, modal background inerting, scroll locking, focus scopes, live-region announcements, positioning, presence, drag sessions, and safe clipboard parsing.
- It ships **zero CSS** and **zero UI components**; application code installs it once so multiple `@zealakit/*` UI packages share a single runtime.

## Entrypoints & Usage Boundaries

- Use public subpaths only: `.`, `./pointer`, `./keyboard`, `./position`, `./floating`, `./presence`, `./drag`, `./clipboard`.
- **Never import `@zealakit/ui-engine/internal` in application code** — `./internal` is reserved exclusively for sibling `@zealakit/*` libraries.
- **CSP & SSR:** Mutates styles strictly via CSSOM (`style.setProperty`, no `innerHTML` or injected `<style>`). Safe to import in SSR; note that `createId()` is a page-wide counter and does not guarantee SSR/CSR parity (use your framework's `useId` for SSR DOM IDs).

## Architecture Alignment

- Keep `@zealakit/ui-engine` calls inside UI/presentation adapters or shared UI infrastructure—never inside core domain or application use-cases.
- Inspect `package.json` and existing framework files before integrating.
