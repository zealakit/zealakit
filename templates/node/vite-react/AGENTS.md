# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (folder roles, naming, routing, placement, post-scaffold cleanup)
- **UI:** [.agents/skills/reactjs/SKILL.md](.agents/skills/reactjs/SKILL.md) — generating, refactoring, and optimizing React UI
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, hook, and component design
- **Rules:** [.agents/rules/](.agents/rules/)

## Non-Negotiable Layout Rules

- **Features:** `src/app/features/<feature>/` only (never `src/features/` or feature-local `api.ts`).
- **APIs & types:** APIs in `src/lib/apis/<resource>.ts` (`src/lib/apis/index.ts`, endpoints in `src/lib/constants/apis/`), models in `src/lib/apis/models/<resource>.model.ts`, types in `features/<feature>/types/` or `src/general.d.ts` (never `src/api/` or `src/types/`).
- **Shell, routes & naming:** `src/layouts/<name>-layout/index.tsx` + `src/app/router/` with `as const` routes in `src/lib/constants/routes/<area>.ts` (`CONSTANTS.ROUTES...`, no raw route strings); `kebab-case` files/folders (never `TaskBoardApp.tsx`); `type` over `interface`.
- **Env & `pnpm`:** active defaults in `.env` (`VITE_PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), read via `import.meta.env` (no hardcoded `localhost` URLs in `src/`); always use `pnpm` (no `npm install` or `package-lock.json`).
- **Verify (audit before smoke test):** re-open `.agents/skills/project-structure/SKILL.md` to audit `src/` before running `zealakit check`, lint/typecheck/tests, and the runtime smoke check.

Path alias: `@/*` → `src/*`.
