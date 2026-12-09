# py-ml-inference

Lean Python tabular ML & batch inference service:

- `src/app/features.py` — shared feature engineering (training & serving parity)
- `src/app/artifacts.py` — Singleton model/artifact loader
- `src/app/inference.py` — batch and single-row scoring

## Run

```bash
uv sync --dev
uv run python -m app.main
uv run pytest
```
