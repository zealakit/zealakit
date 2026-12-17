---
name: docker-rust
description: Build and run Rust server, CLI/worker, or sidecar services in containers using a multi-stage Cargo release Dockerfile. Use when containerizing or updating the Rust container image.
---

# Docker (Rust)

## Commands

- `docker build -t app .` — build the stripped release image

## Layout

- `Dockerfile` — caches `Cargo.toml` / `Cargo.lock` dependency compilation before copying `src/`, builds `--release`, strips the binary, and copies it into `cgr.dev/chainguard/glibc-dynamic:latest` (`USER nonroot`).
- `.dockerignore` — excludes `target/`, `.git`, `.agents`, `.claude`, `.cursor`, and `.env*` from the build context.
- For `rust-tauri-desktop`, Tauri GUI installers are packaged natively via Tauri; this `Dockerfile` targets backend/sidecar Rust binaries under `src-tauri/`.

## Conventions

- Keep secrets and runtime config in environment variables, never baked into the image.
- Only add `compose.yaml` if the service requires backing services (Postgres, Redis, etc.).
- Ask for explicit user confirmation before running `docker build` or `docker compose up`.
