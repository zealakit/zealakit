# py-analytics

Lean Python data analytics and ETL pipeline with explicit stage boundaries:

- `src/app/ingest.py` — CSV/JSON/SQL readers
- `src/app/validate.py` — schema checks, cleaning, and normalization
- `src/app/metrics.py` — cohort and aggregate calculations
- `src/app/outputs.py` — report/file export

## Run

```bash
uv sync --dev
uv run python -m app.main
uv run pytest
```
