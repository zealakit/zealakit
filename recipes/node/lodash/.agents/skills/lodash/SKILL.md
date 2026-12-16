---
name: lodash
description: Use the project's utils barrel (lib/utils/index.ts on web FE, src/utils/index.ts on mobile, shared/utils/index.ts on BE) wrapping common.ts instead of direct child file imports or direct lodash imports.
---

# Common Utility Wrapper (`utils/common.ts` via `utils/index.ts`)

## Barrel Import Rule (Enforced by `zealakit check`)

- **Never import `lodash` directly** outside `utils/common.ts` (enforced by `no-direct-lodash-import`).
- **Always import from the `utils` barrel** (`@/lib/utils` on web FE, `@/utils` on mobile, `$lib/utils` in SvelteKit, `~/lib/utils` in Nuxt, or `shared/utils` in BE) — **never import internal child files directly** such as `@/lib/utils/common`, `@/utils/common`, `@/lib/utils/api`, or `shared/utils/common` (enforced by `no-direct-utils-child-import`).
- `utils/index.ts` re-exports all child utility modules via `export *` (e.g., `export * from "./common";`) so consumers stay decoupled from internal file organization.

## Implementation Guidelines

- Keep `lodash` imports strictly encapsulated inside `lib/utils/common.ts` (web FE), `src/utils/common.ts` (mobile), or `src/shared/utils/common.ts` (BE) using tree-shakeable per-function imports (e.g. `import debounce from "lodash/debounce.js";`).
- Keep exported function names, `type` aliases, and JSDoc comments library-agnostic so the underlying implementation (`lodash`, `es-toolkit`, `remeda`, or native JS) can be swapped with zero call-site changes.
- In backend services (`hono`, `nest`), shared helpers live in `src/shared/utils/common.ts` alongside `assert-never.ts` (re-exported via `src/shared/utils/index.ts`) — never inside `domain/`, `application/`, `infrastructure/`, `interfaces/`, or `presentation/`.
