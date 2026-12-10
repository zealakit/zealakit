# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write Nuxt / Vue UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (`app/` layouts/pages, naming, placement, post-scaffold cleanup)
- **Nuxt:** [.agents/skills/nuxt/SKILL.md](.agents/skills/nuxt/SKILL.md) — Nuxt conventions, auto-imports, server routes
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, composable, and component design
- **Clean Architecture (backend/server lane only):** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — Nitro `server/` API, DB, and backend boundaries (frontend UI follows `project-structure`)
- **Rules:** [.agents/rules/](.agents/rules/)

Everything Vue lives under `app/` (`~/` / `@/`). Locales under `i18n/`. Nitro under `server/`. No top-level `src/`.
