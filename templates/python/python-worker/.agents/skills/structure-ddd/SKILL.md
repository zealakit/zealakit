---
name: structure-ddd
description: >-
  Layer layout for this Python worker: domain, application, infrastructure,
  bootstrap. Use when adding jobs, adapters or wiring the composition root.
---

# Structure DDD (hexagonal) — worker

`src/app/<layer>/<feature>/`; dependency direction `application → domain ← infrastructure`.

| Folder | Responsibility |
| --- | --- |
| `main.py` | Entry: logging, signal handlers, run |
| `worker.py` | The scheduling loop (keep free of business rules) |
| `bootstrap/` | Settings + composition root |
| `application/` | Use cases (what a tick does) |
| `domain/` | Pure stdlib entities, errors, and `Protocol` ports (add when needed; zero ORM/SDK imports) |
| `infrastructure/` | Adapters (queues, HTTP clients, stores) |

Only `bootstrap/container.py` builds concrete adapters. Inspect `pyproject.toml`, `.env.example`, and existing `src/app/` modules before adding files; keep features isolated (no cross-feature internal imports) and add a port before adding a second adapter.
