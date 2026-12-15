---
name: graphql-python
description: FastAPI Strawberry GraphQL transport boundary
---

# GraphQL Transport (Python / FastAPI)

## Boundaries
- Keep Strawberry schema, types, and `GraphQLRouter` strictly inside `src/app/presentation/graphql/`.
- Delegate resolver operations to `app.application` use cases; never put business rules or SQLAlchemy queries inside resolvers.
- Keep `GRAPHQL_PLAYGROUND=false` by default in `.env` and key-only `GRAPHQL_PLAYGROUND=` in `.env.example`.
