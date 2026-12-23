---
name: sqlalchemy
description: SQLAlchemy 2 persistence for this service. Use when adding models, repositories or changing the database session.
---

# SQLAlchemy

- `infrastructure/persistence/database.py` — engine + session factory from `DATABASE_URL` (default `sqlite:///./app.db`).
- `infrastructure/persistence/models.py` — declarative `Base` and ORM models (persistence only; never import ORM models or SQLAlchemy `Session` outside `infrastructure/`).
- `infrastructure/persistence/<feature>/sqlalchemy_<entity>_repository.py` — implements each domain repository port (`Protocol`) using `session_factory`.

## Conventions

- Follow `.agents/skills/sql-schema/SKILL.md` for relational naming, constraints, indexing, write hygiene, and migration lifecycle.
- One session per unit of work; commit inside the repository adapter or via a `UnitOfWork` port (never pass a SQLAlchemy `Session` into `application/` use cases or commit in routers).
- Map ORM rows to domain entities at the repository boundary.
- Tables are created with `Base.metadata.create_all` for local development. Use the `alembic` recipe for real migrations (it sets `AUTO_CREATE_TABLES = False` in `database.py`).
- Set `DATABASE_URL` for other databases (for example `postgresql+psycopg://…` with the `postgres-python` recipe).
