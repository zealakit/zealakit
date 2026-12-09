---
name: structure
description: >-
  Module layout and scaling rules for py-ml-inference: config, errors, schemas,
  features, artifacts, inference.
---

# ML Inference Structure

## 1. Canonical Directory Layout

```text
src/app/
  config.py         # Centralized env/settings (MODEL_ARTIFACT_PATH, batch size)
  errors.py         # Typed validation/artifact/inference exceptions
  schemas/          # Pydantic RawObservation & PredictionResult contracts
  features/         # Deterministic transforms shared by training & serving (features.py)
  artifacts/        # Singleton model/artifact loader & version metadata (artifacts.py)
  inference/        # Batch & single-record scoring entrypoints (inference.py)
  main.py           # Service/CLI entrypoint
tests/              # Mirrors src/app/ (test_inference.py, test_features.py)
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `schemas`, `errors`, `config` | stdlib, `pydantic` | `features`, `artifacts`, `inference` |
| `features` | `errors`, `schemas` | `artifacts`, `inference`, HTTP/DB I/O |
| `artifacts` | `config`, `errors`, `schemas` | `inference`, `features` |
| `inference` | `errors`, `schemas`, `features`, `artifacts` | raw training scripts |

Never duplicate feature logic inside `inference/` — all transforms live in `features/` to prevent training-serving skew.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a module exceeds **~200–250 lines** or supports **2+ model versions/feature groups**, promote `<module>.py` into `<module>/__init__.py` + submodules (e.g., `features/__init__.py`, `features/numeric.py`, `features/categorical.py`) keeping public imports intact.
- **No dumping grounds:** Never create catch-all `helpers.py`, `misc/`, or `utils/` folders.

## 4. Boundary Data Contracts

- Enforce **Pydantic `BaseModel`** or **`@dataclass`** schemas (`RawObservation`, `PredictionResult`) at every module boundary — never pass raw untyped `dict`s between `features`, `artifacts`, and `inference`.

## 5. Config & Test Mirroring

- Centralize artifact paths and runtime flags in `src/app/config.py`.
- Mirror `src/app/` in `tests/` (`test_inference.py`, `test_features.py`) with deterministic fixture rows.
