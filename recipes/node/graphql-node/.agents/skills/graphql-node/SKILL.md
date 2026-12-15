---
name: graphql-node
description: NestJS GraphQL Yoga transport boundary
---

# GraphQL Transport (Node / NestJS)

## Boundaries
- Keep schema definitions, resolvers, and `graphql-yoga` wiring strictly inside `src/presentation/graphql/`.
- Delegate resolver operations to `application` use cases; never put business rules or ORM queries in GraphQL resolvers.
- Keep `GRAPHQL_PLAYGROUND=false` by default in `.env` and key-only `GRAPHQL_PLAYGROUND=` in `.env.example`.
