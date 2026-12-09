# Agent instructions

Lean Python tabular & batch ML inference service with shared `features` module (preventing training-serving skew).

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — ML boundaries (`features -> artifacts -> inference`)
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Entry: `src/app/main.py` (`uv run python -m app.main`). Tests: `uv run pytest`.
