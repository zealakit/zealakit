# FastAPI API

Minimal FastAPI service organized with DDD-inspired layers (same shape as the Node and Go API templates).

## Layout

| Path | Role |
| --- | --- |
| `src/app/main.py` | ASGI entry (`app`) |
| `src/app/bootstrap/` | Composition root and settings |
| `src/app/domain/` | Domain entities, value objects, repository ports (`<feature>/`) |
| `src/app/application/` | Use cases (`<feature>/`) |
| `src/app/infrastructure/` | Persistence and external adapters |
| `src/app/presentation/http/` | Routers (`/health`, `/api/v1/...`) |
| `tests/` | pytest suite (domain, use case, HTTP) |

## Commands

```bash
uv sync                                               # install
uv run uvicorn app.main:app --reload --app-dir src --no-server-header  # run (http://localhost:8000/docs)
uv run pytest                                         # test
uv run ruff check . && uv run ruff format --check .   # lint
```

## Endpoints

- `GET /health` → `{ "status": "ok" }`

Configuration comes from environment variables (see `.env.example`).
