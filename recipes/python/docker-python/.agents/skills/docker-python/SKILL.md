---
name: docker-python
description: Build and run this Python service or AI/analytics pipeline in containers with the multi-stage uv Dockerfile and optional compose.yaml.
---

# Docker

- `docker build -t app .` — multi-stage `cgr.dev/chainguard/python` + `uv` build, running as `USER nonroot`.
- `docker compose up --build` — runs the app + Postgres `db` service (generated **only** when `postgres-python` is selected).

## Conventions

- Dependencies come from `pyproject.toml` / `uv.lock` (`uv sync --frozen --no-dev`); commit `uv.lock` so images are reproducible.
- Mount heavy model weights and datasets at runtime via volumes / environment variables rather than baking them into image layers (`.dockerignore` excludes `models/`, `data/`, `*.bin`, `*.safetensors`, `*.pt`, `*.parquet`, `.agents`, `.claude`, `.cursor`, `.env*`).
- Configuration through environment variables only; never bake secrets into the image.
- Ask for explicit user confirmation before running `docker build` or `docker compose up`.
