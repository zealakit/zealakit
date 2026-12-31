---
name: postgres
description: >-
  PostgreSQL connectivity for this Go service using database/sql and the pgx
  stdlib driver. Use when wiring the pool, adding queries, or handling database
  lifecycle. No ORM.
---

# PostgreSQL (database/sql + pgx)

The recipe provides `internal/infrastructure/database`:

```go
db, err := database.Open(ctx)
if err != nil {
	return nil, fmt.Errorf("open database: %w", err)
}
defer db.Close()
```

## Configuration

`database.ConfigFromEnv()` reads:

| Variable | Required | Default |
| --- | --- | --- |
| `DATABASE_URL` | yes | — |
| `DB_MAX_OPEN_CONNS` | no | `10` |
| `DB_MAX_IDLE_CONNS` | no | `5` |
| `DB_CONN_MAX_LIFETIME` | no | `30m` |
| `DB_CONNECT_TIMEOUT` | no | `5s` |

`Open` pings the database before returning. If ping fails, the pool is closed.

## Lifecycle

- Create the pool once in `internal/bootstrap` (composition root).
- Pass `*sql.DB` to infrastructure adapters; do not use a package-level global.
- Close it on shutdown, after the HTTP server/worker stops.
- Keep `database.Open` out of handlers and tests that do not need a real DB.

## Queries

- Prefer explicit SQL in the infrastructure adapter (`internal/infrastructure/persistence/<feature>/`) that owns the resource.
- Keep `database/sql`, `pgx`, and `internal/infrastructure/database` out of `domain/` and `application/`.
- Always pass `context.Context` and check errors.
- Use `QueryRowContext(...).Scan(...)`; translate `sql.ErrNoRows` and scanned rows into domain errors/entities at the adapter boundary.
- Use parameters (`$1`, `$2`) — never concatenate user input.
- Follow `.agents/skills/sql-schema/SKILL.md` for relational naming, constraints, indexing, write hygiene, and migration lifecycle.
- Do not add an ORM or a generic `Repository[T]` CRUD abstraction for a single use case; define small consumer-owned ports in `domain/` or `application/` and implement them in `infrastructure/`.

## Tests

`database.ConfigFromEnv` has no network dependency. Tests that need a real
PostgreSQL instance should be opt-in (build tag or env guard) and are not part of
`go test ./...` by default.
