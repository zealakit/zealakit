# Agent instructions

This project uses skills and rules for **where files go** and **how to write FastAPI + DDD code**.

## Always follow

- **Structure:** [.agents/skills/structure-ddd/SKILL.md](.agents/skills/structure-ddd/SKILL.md) — layers, composition root, feature placement
- **FastAPI:** [.agents/skills/fastapi/SKILL.md](.agents/skills/fastapi/SKILL.md) — routers, dependencies, settings, testing
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, and adapter design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing DDD layout)
- **Rules:** [.agents/rules/](.agents/rules/)

Entry: `src/app/main.py`. Imports start at `app.` (`src/` is on the path). Use `uv` for everything (`uv sync`, `uv run …`).
