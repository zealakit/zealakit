# Agent instructions

Lean Python RAG & LLM workflow with clean provider/ingestion/retrieval/prompts/evals boundaries.

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — RAG stages (`providers -> ingestion -> retrieval -> prompts -> evals`)
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Entry: `src/app/main.py` (`uv run python -m app.main`). Tests: `uv run pytest`.
