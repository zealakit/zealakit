---
name: docker
description: Build and run this app in containers with the multi-stage Dockerfile and optional compose.yaml. Use when changing the image, adding services, or debugging container startup.
---

# Docker

## Commands

- `docker build -t app .` — build the production image
- `docker compose up --build` — run the app + database service (when `compose.yaml` was generated with an ORM recipe)

## Layout

- `Dockerfile` — lockfile-aware `pnpm` (`corepack enable`, `pnpm install --frozen-lockfile`, with `npm ci` fallback) `deps` → `build` (with prod pruning) → slim `runtime` stage running as the unprivileged `node` user.
- `.dockerignore` — excludes `.git`, `.agents`, `.claude`, `.cursor`, `node_modules`, build output, and `.env*` from the build context.
- `compose.yaml` — generated **only** when an ORM recipe (`prisma`, `drizzle-orm`, `type-orm`, `mikro-orm`) is selected, wiring a healthy Postgres `db` service and `DATABASE_URL`.

## Conventions

- Configuration comes from environment variables; never bake secrets into the image or commit `.env`.
- Keep the runtime stage free of dev dependencies and source files.
- Next.js uses `output: "standalone"`; Nuxt runs `.output/server/index.mjs`; Astro hybrid runs `dist/server/entry.mjs`.
- Change the database engine by editing the `db` image and the `DATABASE_URL` scheme together.
- ORM clients that need a generate step (for example Prisma) must run it in the `build` stage.
- Always ask for explicit user confirmation (showing the exact command) before running `docker build` / `docker compose up` or exposing host ports/volumes.
