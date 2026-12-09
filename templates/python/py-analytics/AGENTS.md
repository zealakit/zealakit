# Agent instructions

Lean Python data analytics & ETL pipeline (`ingest` -> `validate` -> `metrics` -> `outputs`).

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — pipeline stages (`ingest -> validate -> metrics -> outputs`)
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Entry: `src/app/main.py` (`uv run python -m app.main`). Tests: `uv run pytest`.
