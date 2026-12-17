---
name: docker
description: Build and run this Go service in containers with the multi-stage Dockerfile and optional compose.yaml. Use when changing the image, adding services, or debugging container startup.
---

# Docker

## Commands

- `docker build -t app .` — build a static binary into a distroless image
- `docker compose up --build` — run the service with its backing services (when `compose.yaml` was generated)

## Layout

- `Dockerfile` — caches `go.mod` / `go.sum` (`go mod download`) before copying source, builds `./cmd/<entrypoint>` with `CGO_ENABLED=0`, and copies the binary into `cgr.dev/chainguard/static:latest` (`USER nonroot`).
- `.dockerignore` — excludes `.git`, `.agents`, `.claude`, `.cursor`, `.env*`, and build/test artifacts from the build context.
- `compose.yaml` — generated **only** when a backing service (`postgres`, `mysql`, `mongodb`, or `redis`) is selected, wiring healthchecks and connection variables documented in `.env.example`.

## Conventions

- Configuration comes from environment variables; do not bake secrets into the image.
- Keep `go.sum` committed so image builds are reproducible.
- The distroless image has no shell: debug with `docker run --entrypoint sh` on the `build` stage instead.
- Ask for explicit user confirmation before running `docker build` or `docker compose up`.
