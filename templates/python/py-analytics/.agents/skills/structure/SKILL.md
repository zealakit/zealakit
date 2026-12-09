---
name: structure
description: >-
  Module layout and scaling rules for py-analytics: config, errors, schemas,
  ingest, transform, metrics, outputs.
---

# Analytics Pipeline Structure

## 1. Canonical Directory Layout

Start with single-file modules under `src/app/` and promote any growing module into a same-named package without changing import paths:

```text
src/app/
  config.py         # Centralized env/settings parsing (pydantic-settings)
  errors.py         # Typed pipeline exceptions
  schemas/          # Pydantic / @dataclass boundary contracts (or schemas.py initially)
  ingest/           # Raw CSV/JSON/SQL readers (or ingest.py initially)
  transform/        # Validation, cleaning, normalization (validate.py / transform.py)
  metrics/          # Pure cohort & aggregate calculations (metrics.py)
  outputs/          # Report serialization & export adapters (outputs.py)
  main.py           # Pipeline composition entrypoint
tests/              # Mirrors src/app/ (test_ingest.py, test_metrics.py, test_pipeline.py)
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `schemas`, `errors`, `config` | stdlib, `pydantic` | `ingest`, `transform`, `metrics`, `outputs` |
| `ingest` | `config`, `errors`, `schemas` | `metrics`, `outputs` |
| `transform` | `errors`, `schemas` | `ingest`, `outputs`, raw file/network I/O |
| `metrics` | `errors`, `schemas` | `ingest`, `outputs`, raw file/network/DB I/O |
| `outputs` | `config`, `errors`, `schemas` | `ingest`, `transform`, `metrics` |
| `main` | all stages | — |

Zero circular imports. Never mix raw I/O into `metrics`.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a module exceeds **~200–250 lines** or holds **2+ distinct readers/exporters**, promote `<stage>.py` into `<stage>/__init__.py` + focused submodules (e.g., `ingest/__init__.py`, `ingest/csv_reader.py`, `ingest/sql_reader.py`), re-exporting public symbols from `__init__.py` so callers stay unchanged.
- **No dumping grounds:** Never create catch-all `helpers.py`, `misc/`, or `utils/` folders. Place shared contracts in `schemas/` and stage-specific code inside its stage package.

## 4. Boundary Data Contracts

- Pass typed **Pydantic `BaseModel`** or **`@dataclass`** schemas between `ingest` -> `transform` -> `metrics` -> `outputs`.
- Never pass raw untyped `dict[str, Any]` across stage boundaries after `transform`.

## 5. Config & Test Mirroring

- Centralize all environment variables and path/threshold settings in `src/app/config.py`.
- Mirror `src/app/` structure under `tests/` (`tests/test_pipeline.py`, `tests/test_metrics.py`, etc.).
