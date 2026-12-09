# py-ai-agent

Lean Python AI agent & tool-use service:

- `src/app/tools.py` — typed input/output tool registry
- `src/app/state.py` — session memory & step history
- `src/app/guardrails.py` — max steps, timeouts, and output validation
- `src/app/tracing.py` — step/token/latency trace logs
- `src/app/runner.py` — bounded execution loop

## Run

```bash
uv sync --dev
uv run python -m app.main
uv run pytest
```
