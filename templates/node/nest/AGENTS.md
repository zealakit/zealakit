# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write NestJS + DDD code**. Recipe libraries are examples only.

## Always follow

- **Structure:** [.agents/skills/structure-ddd/SKILL.md](.agents/skills/structure-ddd/SKILL.md) — hexagonal layers, feature placement, DI ports/adapters
- **NestJS:** [.agents/skills/nestjs/SKILL.md](.agents/skills/nestjs/SKILL.md) — modules, DI, testing, API / ORM patterns
- **TypeScript:** [.agents/skills/typescript/SKILL.md](.agents/skills/typescript/SKILL.md) — project typing conventions (not a language handbook)
- **JavaScript:** [.agents/skills/javascript/SKILL.md](.agents/skills/javascript/SKILL.md) — project ESM/async/naming defaults
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, and adapter design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing DDD layout)
- **Rules:** [.agents/rules/](.agents/rules/)

Entry: `src/bootstrap/main.ts`. Path alias: `@/*` → `src/*`. Keep `.js` extensions under `nodenext` (e.g. `@/application/.../handler.js`).
