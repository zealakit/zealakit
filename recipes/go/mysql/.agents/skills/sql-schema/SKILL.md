---
name: sql-schema
description: >-
  ORM-agnostic SQL-first relational schema, indexing, integrity, migration, and
  distributed SQL conventions for DB-backed Node, Go, Python, and Rust services.
  Applies strictly to the server/persistence lane; never frontend client code or non-SQL stores.
---

# SQL-First Schema Conventions (`sql-schema`)

- **Server/Persistence Lane Only:** In single-repo hybrid apps (`next`, `nuxt`, `astro-react-hybrid`), applies strictly to server/persistence code (`app/api/`, Server Actions, `server/persistence/`, `src/lib/persistence/`, `migrations/`, `prisma/`) — never client components or browser bundles.
- **Non-SQL boundary:** Non-relational stores follow their dedicated recipe skills (`redis`, `mongodb`) or app-local docs.

## 1. Five-Layer Ownership Boundary

1. **`ba` (`data-events.md`):** Logical ERD, entities, relationships, state transitions, privacy/retention, `EVT-*` payloads (storage-agnostic).
2. **`system-design`:** DB engine choice, bounded-context ownership, consistency/transaction boundaries, Tier B gating.
3. **`sql-schema` (this file):** Physical relational naming, PK/FK/constraints, indexes, write hygiene, migration safety, dialect guardrails, distributed SQL guardrails.
4. **Per-ORM / migration recipe skill:** File paths, CLI commands, driver/pool lifecycle, ORM DSL, row-to-domain mapping.
5. **App-local docs:** Project-specific engine quirks (SQLite locks, RLS, partitioning, retention exceptions).

## 2. Authoring SSOT & Precedence

"SQL-first" is a **relational design and SQL-review discipline**, never a mandate to bypass ORM migration pipelines.

| Workflow | Recipes | Authoring SSOT | Review Rule |
| --- | --- | --- | --- |
| **SQL-authored** | `goose`, `sqlc`, `sqlx`, raw `postgres`/`mysql` | Versioned `.sql` migrations (with `goose` + `sqlc`, keep `db/schema/schema.sql` synced in the same commit) | Review raw SQL DDL and constraints directly |
| **DSL-authored, SQL-reviewed** | `drizzle-orm`, `prisma`, `sqlalchemy` + `alembic`, `type-orm`, `mikro-orm`, `sea-orm` | ORM schema/models (never add a parallel hand-written migration folder) | Inspect generated SQL migrations before apply; forbid `synchronize: true`, `db push`, and `create_all` in shared/prod |

## 3. Naming, Table Archetypes & Contextual Primary Keys

- **Naming:** Plural `snake_case` tables, `snake_case` columns, explicit primary keys, `<singular>_id` FKs with explicit `ON DELETE` (`RESTRICT` / `CASCADE` / `SET NULL`), deterministic constraint/index prefixes (`pk_`, `fk_`, `uq_`, `ck_`, `idx_`, optional `trg_` for triggers).
- **Table archetypes:** Mutable entities carry `created_at` + `updated_at` (UTC). Append-only audit/event/outbox tables carry `created_at` / `occurred_at` only (omit `updated_at` and `deleted_at`). Join tables use composite PKs or a surrogate PK + unique pair.
- **Deletion default:** Hard-delete with explicit `ON DELETE`. Opt into `deleted_at` only when domain recovery or audit requires it.
- **Contextual PK defaults:** `BIGINT GENERATED ALWAYS AS IDENTITY` / `BIGSERIAL` / `INTEGER PRIMARY KEY` for internal OLTP tables; app-generated `UUIDv7` (or ULID) for distributed/public IDs (portable across PostgreSQL 17, SQLite, MySQL); `TEXT` only for controlled natural keys/slugs.

## 4. Integrity, Indexing & Shared Write Hygiene

- Enforce `NOT NULL`, `UNIQUE`, `CHECK`, and FK constraints at the DB layer before relying on app-level checks; separate domain/state tables from append-only audit/event tables.
- Add indexes only for verified `REQ-*` filters, joins, sorts, or uniqueness paths; avoid speculative write-amplifying indexes.
- **Write & query hygiene:** Scope queries/writes by tenant/owner in SQL `WHERE` clauses; prefer targeted `UPDATE ... WHERE` (checking affected row count) over read-then-save to avoid resurrecting concurrently deleted rows; rely on DB unique constraints mapped to conflict errors (`409`) instead of racy check-then-insert; keep transactions short with zero external HTTP/queue calls inside; prefer cursor/keyset pagination over deep `OFFSET`; store timestamps in UTC; use exact integer/decimal types for money; batch or explicitly join to prevent N+1.

## 5. Environment-Gated Migrations, Seeds & Dialect Matrix

- **Pre-launch / local dev / unmerged branches:** Squashing, rewriting unreleased migrations, and local resets are permitted.
- **Shared / staging / production (already-applied migrations):** Never edit an applied migration. Use **expand -> backfill -> switch read/write -> contract** for destructive or type-changing changes. Require explicit operator review before destructive DDL. `Down` scripts are for local/dev rollback only on tools that support them (`goose`, `alembic`); forward-only tools (`drizzle-kit`, `prisma`) recover via new forward migrations.
- **Three-way data split:** (1) DDL migrations (+ required static lookup rows only), (2) separate idempotent dev/test seed scripts (never auto-run in prod migrations; zero secrets or real PII), (3) isolated per-test fixtures.

| Concern | PostgreSQL | SQLite | MySQL |
| --- | --- | --- | --- |
| Foreign keys | Enforced by default | Require `PRAGMA foreign_keys = ON` per connection | Enforced on InnoDB |
| UTC timestamp | `TIMESTAMPTZ` | ISO-8601 UTC `TEXT` (or integer epoch) | `DATETIME(6)` (UTC DSN) |
| App-generated UUIDv7 | `uuid` | `TEXT` or `BLOB(16)` | `BINARY(16)` or `CHAR(36)` |
| Soft-delete uniqueness | Partial index `WHERE deleted_at IS NULL` | Partial index `WHERE deleted_at IS NULL` | No partial index; use generated column or active flag |

- **Tier B Opt-In Gate:** RLS, partitioning, materialized views, and DB triggers belong in app-local docs only when justified by `system-design`.

## 6. Security & Verification Expectations

- Parameterized queries only (zero raw string interpolation of user input).
- Least-privilege DB roles for runtime app connections vs. migration runners.
- Zero secrets, tokens, or real PII in seed scripts or test fixtures.
- Every schema, constraint, or migration change ships constraint/migration tests covering unique violation, FK violation, `NOT NULL` rejection, and rollback/idempotency where supported — not happy-path inserts alone.

## 7. Distributed SQL & Multi-Node Guardrails

- Avoid cross-shard joins and uncoordinated distributed transactions (2PC); prefer the transactional outbox pattern + idempotent consumers (`event_id` / `idempotency_key` deduplication) across service or shard boundaries.
- Select shard/partition keys to co-locate tenant or aggregate queries; mitigate hot keys with composite/salted keys or bounded write buffering.
- Keep migrations strictly forward-only **expand -> backfill -> switch read/write -> contract** across rolling deployments so old and new app instances coexist safely during multi-node rollout.

## 8. Optional PostgreSQL CMS Reference Profile (`cms_schema.sql`)

Non-mandatory PostgreSQL-only reference style (never a cross-dialect mandate for SQLite, MySQL, or ORMs):

- **PG-specific patterns:** `TIMESTAMPTZ NOT NULL DEFAULT NOW()`, explicit `ON DELETE` (`CASCADE` on owned joins/translations; `RESTRICT` on reference parents), natural-key PK (`locales.code`), composite PKs on join/translation tables, partial indexes (`WHERE is_default = TRUE AND deleted_at IS NULL`, `WHERE status = 'temporary' AND expires_at IS NOT NULL AND deleted_at IS NULL`, `WHERE status = 'scheduled' AND scheduled_at IS NOT NULL`, `(locale_code, published_at DESC) WHERE status = 'published'`, `(menu_id, parent_id, sort_order) WHERE status = 'active' AND deleted_at IS NULL`), `CHECK` guards (`size_bytes >= 0`, dimensions `> 0`), and opt-in `set_updated_at()` trigger (`trg_<table>_updated_at`).
- **Portability caveats:** `CREATE TYPE ... AS ENUM`, `JSONB`, `TEXT[]`, and `DEFAULT gen_random_uuid()` are PostgreSQL-only; map to `CHECK (... IN (...))`, JSON text, join tables, or app-generated `UUIDv7` on SQLite/MySQL.
- **Soft-delete & `UNIQUE` collision:** Treat widespread `deleted_at` (with parity across parents, `locales`, and `*_translations`) as an opt-in recovery profile, not the default. Plain `UNIQUE` on `email`/`code`/`object_key` and `UNIQUE (locale_code, slug)` blocks reusing soft-deleted values; use partial unique indexes (`WHERE deleted_at IS NULL` in PostgreSQL/SQLite; generated column/active flag in MySQL) when reuse is required.
- **Prefix consistency & dual-status drift:** Prefer `uq_` over `idx_` on unique guards (e.g., `uq_locales_single_default`). When both parent and translation carry status enums (`articles` vs. `article_translations`, `menu_items` vs. `menu_item_translations`), designate authoritative lifecycle status and test invalid parent/child state pairs.
