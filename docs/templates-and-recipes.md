# Zealakit Templates & Recipes

Complete catalog of bundled templates, recipes, stacks, and examples.

## Templates

| ID                   | Kind       | Stack                                 | Dev / Check command                                  |
| -------------------- | ---------- | ------------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite 8 + React 19 + TypeScript        | `pnpm dev`                                           |
| `vite-vue`           | Client     | Vite 8 + Vue + TypeScript             | `pnpm dev`                                           |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS         | `pnpm dev`                                           |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript    | `pnpm dev`                                           |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM     | `pnpm dev`                                           |
| `next`               | Hybrid     | Next.js App Router + TypeScript       | `pnpm dev`                                           |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                     | `pnpm dev`                                           |
| `nest`               | Server     | NestJS + TypeScript                   | `pnpm start:dev`                                     |
| `hono`               | Server     | Hono + TypeScript                     | `pnpm dev`                                           |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)                  | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                     | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)         | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff          | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)            | `uv run python -m app.main`                          |
| `py-analytics`       | Infra      | Python ETL / analytics pipeline (uv)  | `uv run python -m app.main`                          |
| `py-ai-rag`          | Server     | Python AI / RAG workflow (uv)         | `uv run python -m app.main`                          |
| `py-ai-agent`        | Server     | Python AI agent & tool-use (uv)       | `uv run python -m app.main`                          |
| `py-ml-inference`    | Server     | Python tabular / batch inference (uv) | `uv run python -m app.main`                          |
| `rust-file-io`       | Infra      | Rust bounded-memory file/stream I/O   | `cargo test`                                         |
| `rust-cli-worker`    | Infra      | Rust CLI & local worker               | `cargo run`                                          |
| `rust-service`       | Server     | Rust HTTP / realtime service          | `cargo run`                                          |
| `rust-wasm-core`     | Infra      | Rust WebAssembly & cross-target core  | `cargo test`                                         |
| `rust-desktop`       | Client     | Rust Tauri v2 + React/Vite 8 desktop  | `pnpm tauri:dev`                                     |

---

## Recipes

Choose **at most one** recipe per exclusive category (linter, state, UI kit, HTTP client, ORM).

Non-exclusive recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) combine freely with compatible templates. `client-shared-pieces` is added automatically on Vite, Astro, Next, and Nuxt.

| Recipe                                              | Category          | Templates                                | Adds                                                                                                                                             |
| --------------------------------------------------- | ----------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `oxc`                                               | Linter            | All Node templates                       | Oxlint + Oxfmt (default / recommended Node linter)                                                                                               |
| `biome`                                             | Linter            | All Node templates                       | Lint + format scripts                                                                                                                            |
| `eslint`                                            | Linter            | All Node templates                       | ESLint flat config                                                                                                                               |
| `zustand`                                           | State             | Vite React, Astro, Next                  | Zustand store example                                                                                                                            |
| `pinia`                                             | State             | Vite Vue, Nuxt                           | Pinia store example                                                                                                                              |
| `nanostores`                                        | State             | Vite, Astro, Next, Nuxt                  | Nanostores example                                                                                                                               |
| `hookform-zod`                                      | Forms             | Vite React, Astro, Next                  | React Hook Form + Zod                                                                                                                            |
| `vee-validate-zod`                                  | Forms             | Vite Vue, Nuxt                           | VeeValidate + Zod                                                                                                                                |
| `kyjs`                                              | HTTP              | Vite, Astro, Next, Nuxt                  | Ky client                                                                                                                                        |
| `axios`                                             | HTTP              | Vite, Astro, Next, Nuxt                  | Axios client                                                                                                                                     |
| `antd`                                              | UI                | Vite React, Astro, Next                  | Ant Design setup                                                                                                                                 |
| `mui`                                               | UI                | Vite React, Astro, Next                  | MUI setup                                                                                                                                        |
| `shadcn-ui`                                         | UI                | Vite React, Astro, Next                  | Tailwind + shadcn/ui                                                                                                                             |
| `shadcn-vue`                                        | UI                | Vite Vue, Nuxt                           | Tailwind + shadcn-vue                                                                                                                            |
| `nuxt-ui`                                           | UI                | Vite Vue, Nuxt                           | Tailwind + Nuxt UI                                                                                                                               |
| `storybook`                                         | Docs / testing    | Vite, Astro, Next, Nuxt                  | Storybook config + scripts                                                                                                                       |
| `docs` / `docs-go` / `docs-python`                  | Documentation     | Node / Go / Python                       | Agent-ready README workflow (`repo-docs` skill)                                                                                                  |
| `vitest`                                            | Testing           | Vite, Astro, Next, Nuxt                  | Vitest + Testing Library, sample test                                                                                                            |
| `tanstack-query`                                    | Data fetching     | Vite React/Vue/Svelte, Next, Nuxt        | Query provider + example hook                                                                                                                    |
| `better-auth`                                       | Auth              | Next, Nuxt, Hono, Astro hybrid           | Better Auth server + client + route handler                                                                                                      |
| `nest-auth`                                         | Auth              | Nest                                     | JWT login endpoint + bearer-token guard                                                                                                          |
| `github-actions*`                                   | CI                | Node / Go / Python                       | CI workflow matching selected recipes                                                                                                            |
| `docker*`                                           | Infrastructure    | Node / Go / Python / Rust                | Multi-stage non-root `Dockerfile` + `.dockerignore` (`compose.yaml` only when DB/Redis exists)                                                   |
| `tauri-shell`                                       | Infrastructure    | Node client & hybrid                     | Tauri v2 desktop shell (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`)                                         |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | ORM wiring + agent skill (SQLite `data/app.db` default)                                                                                          |
| `postgres` / `mysql` / `mongodb`                    | Database          | Go templates                             | pgx / MySQL / MongoDB v2 driver                                                                                                                  |
| `goose` / `sqlc` / `redis`                          | Go DB & Cache     | Go templates                             | Embedded SQL migrations, `sqlc.yaml`, or `go-redis`                                                                                              |
| `sqlalchemy` / `alembic` / `postgres-python`        | Python Data       | Python templates                         | SQLAlchemy 2, Alembic migrations, or `psycopg`                                                                                                   |
| `tailwindcss` / `unocss` / `sass`                   | CSS               | Node client & hybrid                     | CSS/styling (`tailwindcss` auto-wires `@tailwindcss/vite` or `@tailwindcss/postcss` + `@import "tailwindcss";`)                                  |
| `lodash`                                            | Utils (opt-in)    | Node client, hybrid, server              | Helpers in `utils/common.ts`, re-exported via `utils/index.ts`                                                                                   |
| `zealakit-*` (16 recipes)                           | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 headless primitives + `ui-engine` + Lucide icons) + 15 individual `-w`/`add` recipes |

> **Hybrid caveat:** ORM on Next, Nuxt, or Astro hybrid fits small apps; prefer a dedicated backend (`hono`, `nest`, `gin-api`, `fastapi-api`) for production APIs.

---

## Examples

```bash
# SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Next.js: shadcn/ui + Storybook
zealakit create next-web -t next -w oxc,shadcn-ui,storybook -y

# Full-stack pnpm monorepo (dedicated shop/ directory)
zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y

# Cross-ecosystem polyrepo (shop-web/ + shop-api/)
zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y
```
