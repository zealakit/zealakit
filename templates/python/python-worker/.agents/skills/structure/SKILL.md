---
name: structure
description: >-
  Module layout and scaling rules for python-worker: config, errors, schemas,
  bootstrap, worker, application, infrastructure.
---

# Worker Structure

## 1. Canonical Directory Layout

```text
src/app/
  config.py         # Centralized env/settings (TICK_INTERVAL_SECONDS, LOG_LEVEL)
  errors.py         # Typed worker/adapter exceptions
  schemas/          # Typed job/tick payload models (Pydantic / @dataclass)
  bootstrap/        # Shared Singleton client & handler wiring
  application/      # Task/tick use-case handlers (ProcessTick)
  infrastructure/   # External adapters (queues, HTTP clients, stores)
  worker.py         # Scheduling loop only (keep free of task business logic)
  main.py           # Entrypoint: logging, signal handlers, run
tests/              # Mirrors src/app/ (test_worker.py, test_application.py)
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `schemas`, `errors`, `config` | stdlib, `pydantic` | `application`, `infrastructure`, `worker` |
| `application` | `errors`, `schemas` (ports only) | `worker`, concrete `infrastructure` SDKs |
| `infrastructure` | `config`, `errors`, `schemas` | `worker`, `application` |
| `bootstrap` | `config`, `application`, `infrastructure` | — |
| `worker` | `config`, `application` | direct `infrastructure` SDKs |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a module exceeds **~200–250 lines** or holds **2+ job handlers/adapters**, promote `<module>.py` into `<module>/__init__.py` + focused submodules preserving `__init__.py` exports.
- **No dumping grounds:** Never create catch-all `helpers.py`, `misc/`, or `utils/` folders.

## 4. Boundary Data Contracts

- Pass typed **Pydantic `BaseModel`** or **`@dataclass`** job/result contracts across `worker`, `application`, and `infrastructure` — never raw untyped `dict` payloads.

## 5. Config & Test Mirroring

- Centralize all environment variables in `src/app/config.py`.
- Mirror `src/app/` in `tests/` using in-memory stub adapters.
