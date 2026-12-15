# Go stdlib API

Minimal Go HTTP API using only the Standard Library (`net/http`, `log/slog`, `context`), with clean HTTP routing/config/health and grow-on-demand service and domain boundaries.

## Layout

| Path | Role |
| --- | --- |
| `cmd/api/` | Process entry (`main`) |
| `internal/bootstrap/` | Composition root — wire config, logger, features, server |
| `internal/infrastructure/` | Config, logging, persistence/external adapters |
| `internal/presentation/http/` | Handlers, middleware, router, JSON helpers |

## Commands

```bash
make run     # go run ./cmd/api
make test    # go test ./...
make vet     # go vet ./...
make build   # go build -o bin/api ./cmd/api
```

## Endpoints

- `GET /health` → `{ "status": "ok" }`

## Configuration

See `.env.example`. Variables are read from the process environment (no automatic `.env` loading).

## Agent guidance

See [AGENTS.md](AGENTS.md) and [.agents/skills/structure-ddd/SKILL.md](.agents/skills/structure-ddd/SKILL.md).
