# Agent instructions

Lean Python AI agent & tool-use service with typed tools, session state, guardrails, and step tracing.

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — agent runtime (`providers -> tools -> state -> guardrails -> tracing -> runner`)
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Entry: `src/app/main.py` (`uv run python -m app.main`). Tests: `uv run pytest`.
