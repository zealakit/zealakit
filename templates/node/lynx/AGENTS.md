# Agent instructions

This project uses `.agents/skills/` and `.agents/rules/` for **where files go** and **how to write Lynx UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (folder roles, naming, navigation, placement)
- **Lynx UI & Threading:** [.agents/skills/lynx/SKILL.md](.agents/skills/lynx/SKILL.md) — dual-thread (`'main thread'` vs `'background only'`), Lynx primitives, CSS subset, Rspeedy rules
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, hook, and component design
- **Rules:** [.agents/rules/](.agents/rules/)

## Non-Negotiable Layout Rules

- **Features:** `src/app/features/<feature>/` only (never `src/features/` or feature-local `api.ts`).
- **APIs & types:** APIs in `src/lib/apis/<resource>.ts` (`src/lib/apis/index.ts`, endpoints in `src/lib/constants/apis/`), models in `src/lib/apis/models/<resource>.model.ts`, types in `features/<feature>/types/` or `src/general.d.ts` (never `src/api/` or `src/types/`).
- **Navigation & naming:** Lightweight typed screen stack in `src/app/navigation/` with `as const` screen names in `src/lib/constants/routes/` (`CONSTANTS.ROUTES...`, no raw route strings); `kebab-case` files/folders; `type` over `interface`.
- **Env & `pnpm`:** active defaults in `.env` (`PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), read via `import.meta.env.PUBLIC_*` in `src/configs/env.ts` (no hardcoded `localhost` URLs in `src/`); always use `pnpm` (never `npm install` or `package-lock.json`).
- **Localization:** inspect `src/lib/constants/locales/` and `src/assets/locales/` first; register all UI copy across supported locales with matching keys and render via `useTranslation()` rather than hardcoding JSX text.
- **Verify (audit & offline checks):** re-open `.agents/skills/project-structure/SKILL.md` to audit `src/`, run `zealakit check` + lint/typecheck/unit tests/`pnpm build`, and give the user the exact run command (`pnpm dev`) to start Rspeedy.

Path alias: `@/*` → `src/*`.
