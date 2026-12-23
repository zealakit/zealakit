---
name: sea-orm
description: >-
  SeaORM persistence conventions for Rust APIs: DatabaseConnection, entities,
  migrations, repository implementations in infrastructure/, and strict DDD isolation.
---

# SeaORM (Infrastructure Persistence)

## Core Rules

1. **DDD Isolation:** Keep all `sea_orm` entities, `ActiveModel` mutations, queries, and `DatabaseConnection` wiring inside `src/infrastructure/` and `migrations/`. Never import `sea_orm::*` into `src/domain/`, `src/application/`, or `src/presentation/`.
2. **Domain Ports:** Define repository traits and domain structs in `src/domain/` and map SeaORM `Model`s to domain types inside `src/infrastructure/`.
3. **Migrations & Seeds:** Follow `.agents/skills/sql-schema/SKILL.md`. Place ordered SQL migrations in `migrations/` (`0001_init.sql`, …) with only required static bootstrap lookup rows (`ON CONFLICT DO NOTHING`); keep dev/test seed data and fixtures out of production migrations.
4. **Environment Hygiene:** Read `DATABASE_URL` via `AppConfig` from `.env` (gitignored); keep `.env.example` key-only (`DATABASE_URL=`) and zero hardcoded `postgresql://` or `sqlite://` strings in `src/`.
5. **Local Postgres:** Start Postgres via `docker compose up -d` (`docker-compose.yml` uses `postgres:17-alpine` with healthcheck and named volume `pgdata`).
