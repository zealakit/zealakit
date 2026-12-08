# Agent instructions

This project uses skills and rules for **where files go** and **how to write asyncio worker code**.

## Always follow

- **Structure:** [.agents/skills/structure-ddd/SKILL.md](.agents/skills/structure-ddd/SKILL.md) — layers and composition root
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, and adapter design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing layout)
- **Rules:** [.agents/rules/](.agents/rules/)

Entry: `src/app/main.py` (`uv run python -m app.main`). Imports start at `app.`; use `uv` for everything.
