# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (folder roles, naming, routing, placement, post-scaffold cleanup)
- **UI:** [.agents/skills/vuejs/SKILL.md](.agents/skills/vuejs/SKILL.md) — generating, refactoring, and optimizing Vue UI
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, composable, and component design
- **Rules:** [.agents/rules/](.agents/rules/)

## Non-Negotiable Layout Rules

- **Features:** put all features **only** in `src/app/features/<feature>/` (never create `src/features/`).
- **APIs & types:** put API functions in `src/lib/apis/<resource>.ts` (exported via `src/lib/apis/index.ts`, with endpoints in `src/lib/constants/apis/`) and models in `src/lib/apis/models/<resource>.model.ts` — never place `api.ts`, `apis.ts`, or `*.api.ts` inside `src/app/features/` or `src/api/`; put feature types in `src/app/features/<feature>/types/` or `src/general.d.ts` (never `src/types/`).
- **Naming:** use `kebab-case` for all source files and folders (never `TaskBoardApp.vue`).
- **Shell & routes:** use `src/layouts/<name>-layout/index.vue` + `src/app/router/` (never inline layout chrome in `App`); define all route paths with `as const` in `src/lib/constants/routes/<area>.ts` (`CONSTANTS.ROUTES...`) and never hardcode raw route strings in router configs, `router.push(...)`, or links.
- **TypeScript:** prefer `type` over `interface` and `as const` constants-first typing.
- **Env & URLs:** never hardcode `http://localhost:...`, `http://127.0.0.1:...`, or ports in `src/`; define active defaults in `.env` (`VITE_PUBLIC_API_URL=http://localhost:3000`) and read via `import.meta.env`.
- **Package manager:** always use `pnpm` (`pnpm install`, `pnpm dev`, `pnpm exec ...`); never run `npm install` or keep `package-lock.json`.
- **Verify (audit before smoke test):** before running the app smoke test, re-open `.agents/skills/project-structure/SKILL.md` and audit `src/` (`src/app/features/`, `src/lib/apis/models/*.model.ts`, `src/layouts/*-layout/index.vue`, `kebab-case`, `type` over `interface`), run `zealakit check` + lint/typecheck/tests, and then run the runtime smoke check.

Path alias: `@/*` → `src/*`.
