# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (folder roles, naming, routing, placement, post-scaffold cleanup)
- **UI:** [.agents/skills/vuejs/SKILL.md](.agents/skills/vuejs/SKILL.md) — generating, refactoring, and optimizing Vue UI
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, composable, and component design
- **Rules:** [.agents/rules/](.agents/rules/)

## Non-Negotiable Layout Rules

- **Features:** `src/app/features/<feature>/` only (never `src/features/` or feature-local `api.ts`).
- **APIs & types:** APIs in `src/lib/apis/<resource>.ts` (`src/lib/apis/index.ts`, endpoints in `src/lib/constants/apis/`), models in `src/lib/apis/models/<resource>.model.ts`, types in `features/<feature>/types/` or `src/general.d.ts` (never `src/api/` or `src/types/`).
- **Shell, routes & naming:** `src/layouts/<name>-layout/index.vue` + `src/app/router/` with `as const` routes in `src/lib/constants/routes/<area>.ts` (`CONSTANTS.ROUTES...`, no raw route strings); `kebab-case` files/folders (never `TaskBoardApp.vue`); `type` over `interface`.
- **Env & `pnpm`:** active defaults in `.env` (`VITE_PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), read via `import.meta.env` (no hardcoded `localhost` URLs in `src/`); always use `pnpm` (no `npm install` or `package-lock.json`).
- **Localization:** inspect `src/lib/constants/locales/` and `src/assets/locales/` first; register all UI copy across supported locales with matching keys and render via `$t(...)` / `useTranslation()` rather than hardcoding template text.
- **Verify (audit & static checks):** re-open `.agents/skills/project-structure/SKILL.md` to audit `src/`, run `zealakit check` + lint/typecheck/build/tests, and give the user the exact run command (`pnpm dev`) to start the app.

Path alias: `@/*` → `src/*`.
