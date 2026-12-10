# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write Astro + React UI**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md) — **read BEFORE creating any feature files** (pages, layouts, islands, lib placement, post-scaffold cleanup)
- **Astro:** [.agents/skills/astro/SKILL.md](.agents/skills/astro/SKILL.md) — Astro-first architecture, hydration, server-first data
- **UI:** [.agents/skills/reactjs/SKILL.md](.agents/skills/reactjs/SKILL.md) — React island patterns
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, hook, and component design
- **Clean Architecture (backend/server lane only):** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — API routes, Actions, and server/DB boundaries (frontend UI follows `project-structure`)
- **Rules:** [.agents/rules/](.agents/rules/)

Path alias: `@/*` → `src/*`. Server surfaces: `src/middleware.ts`, `src/actions/`, `src/pages/api/` (keep thin; delegate business logic and persistence to `src/lib/`).
