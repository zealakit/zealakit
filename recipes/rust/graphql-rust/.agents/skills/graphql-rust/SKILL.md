---
name: graphql-rust
description: Axum async-graphql transport boundary
---

# GraphQL Transport (Rust / Axum)

## Boundaries
- Keep `async-graphql` schema, resolvers, and Axum handler strictly inside `src/presentation/graphql/`.
- Delegate resolver operations to `application` services (`state.health_service`); never put domain rules or SQL queries inside GraphQL resolvers.
- Keep `GRAPHQL_PLAYGROUND=false` by default in `.env` and key-only `GRAPHQL_PLAYGROUND=` in `.env.example`.
