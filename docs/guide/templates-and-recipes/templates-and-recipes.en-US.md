# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Complete catalog of bundled templates, recipes, stacks, and examples.

## Templates

| ID | Kind | Stack | Dev / Check command |
| --- | --- | --- | --- |
| `vite-react` | Client | Vite 8 + React 19 + TypeScript | `pnpm dev` |
| `vite-vue` | Client | Vite 8 + Vue + TypeScript | `pnpm dev` |
| `vite-svelte` | Client | SvelteKit SPA + Svelte 5 + TS | `pnpm dev` |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript | `pnpm dev` |
| `astro-react-hybrid` | Hybrid | Astro + React SSR / Actions / ORM | `pnpm dev` |
| `next` | Hybrid | Next.js App Router + TypeScript | `pnpm dev` |
| `nuxt` | Hybrid | Nuxt + TypeScript | `pnpm dev` |
| `nest` | Server | NestJS + TypeScript | `pnpm start:dev` |
| `hono` | Server | Hono + TypeScript | `pnpm dev` |
| `stdlib-api` | Server | Go HTTP API (stdlib) | `make run` |
| `gin-api` | Server | Go HTTP API (Gin) | `make run` |
| `stdlib-worker` | Infra | Go background worker (stdlib) | `make run` |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |
| `file-io` | Infra | Rust bounded-memory file/stream I/O | `cargo test` |
| `cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `axum-api` | Server | Rust HTTP / realtime service (Axum, default) | `cargo run` |
| `actix-api` | Server | Rust high-throughput HTTP service (Actix Web) | `cargo run` |
| `wasm-core` | Infra | Rust WebAssembly & cross-target core | `cargo test` |
| `tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `gpui-app` | Client | Rust native GPU desktop app (GPUI, opt-in pre-1.0) | `cargo run` |
| `embedded-mcu` | Infra | Rust `no_std` MCU baseline (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | Rust ESP32 baseline (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Rust `std` Linux edge/gateway baseline (ports & adapters) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Text-only Godot 4 starter (`game/project.godot`, `game/core/l10n.gd`, lowercase `en-us`/`vi-vn` `.po`/`.pot` with `msgctxt` domains; `zealakit check` enforces LFS/manifest/default-key rules) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TypeScript starter (`~0.4.16`, pure `src/sim/` + `src/core/l10n/`, sharded `en-us`/`vi-vn` namespaces; `zealakit check` enforces LFS/manifest/default-key rules, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Localization namespace boundary:** Across FE (`en`/`vi` or lowercase BCP 47) and `scope: game` (canonical lowercase BCP 47 such as `en-us`, `vi-vn`), keep `field` (form labels, placeholders, column headers, filter/attribute/stat labels) separate from `common` (shared cross-surface primitives: app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (verbs/buttons), `message` (errors/toasts/notices), and game-only `status` / `dialogue`. Do not dump `field` into `common` (create `field` on demand with no empty `.gitkeep` stubs).

---

## Recipes

Choose **at most one** recipe per exclusive category (linter, state, UI kit, HTTP client, ORM).

Non-exclusive recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) combine freely with compatible templates. `client-shared-pieces` is added automatically on Vite, Astro, Next, and Nuxt; `zealakit-rn-foundation` is added automatically on `react-native`.

| Recipe | Category | Templates | Adds |
| --- | --- | --- | --- |
| `oxc` | Linter | All Node templates | Oxlint + Oxfmt (default / recommended Node linter) |
| `biome` | Linter | All Node templates | Lint + format scripts |
| `eslint` | Linter | All Node templates | ESLint flat config |
| `zustand` | State | Vite React, Astro, Next, React Native | Zustand store example |
| `pinia` | State | Vite Vue, Nuxt | Pinia store example |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Nanostores example |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Ky client |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Axios client |
| `antd` | UI | Vite React, Astro, Next | Ant Design setup |
| `mui` | UI | Vite React, Astro, Next | MUI setup |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | Accessible RN primitives + semantic tokens (auto-includes `nativewind`) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Storybook config + scripts |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Agent-ready README workflow (`repo-docs` skill) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, sample test |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + example hook |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Better Auth server + client + route handler |
| `nest-auth` | Auth | Nest | JWT login endpoint + bearer-token guard |
| `rust-auth` | Auth | `axum-api`, `actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | Multi-stage non-root `Dockerfile` + `.dockerignore` (`compose.yaml` only when DB/Redis exists) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Tauri v2 desktop shell (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | ORM wiring + agent skill (SQLite `data/app.db` default) |
| `postgres` / `mysql` / `mongodb` | Database | Go templates | pgx / MySQL / MongoDB v2 driver |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Go templates | Embedded SQL migrations, `sqlc.yaml`, or `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Python templates | SQLAlchemy 2, Alembic migrations, or `psycopg` |
| `sqlx` / `sea-orm` | ORM | `axum-api`, `actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/styling (`tailwindcss` auto-wires `@tailwindcss/vite` or `@tailwindcss/postcss` + `@import "tailwindcss";`) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Helpers in `utils/common.ts`, re-exported via `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>` root wrapper, WebView bridge, keyboard, measure, viewport, announcer, app-state) |
| `react-native-compat` | Documentation (opt-in) | `react-native` | Zero-dependency native/Expo Go/New Arch guide & read-only RN Directory skill (`zealakit deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 headless primitives + `ui-engine` + Lucide icons) + 15 individual `-w`/`add` recipes |
| `xyflow` / `tanstack-charts` / `unovis` | Visualization (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Encapsulated `components/diagrams/` & `components/charts/` wrappers, SSR/client boundaries & agent guardrails (tables remain `@zealakit/datagrid`) |

> **Hybrid caveat:** ORM on Next, Nuxt, or Astro hybrid fits small apps; prefer a dedicated backend (`hono`, `nest`, `gin-api`, `fastapi-api`) for production APIs. **Visualization routing note:** When using `shadcn-ui`, `shadcn-vue` (wraps Unovis), `antd`, `mui`, or `nuxt-ui`, prefer their official chart stacks for standard charts and opt into `tanstack-charts` or `unovis` via `-w` / `zealakit add` only for cross-framework consistency, headless/custom UI (`zealakit-headless-kit` / `Zealestial UI`), or specialized visuals. **Mobile rich-text, Markdown & calendar reference notes (documentation-only, not bundled):** see [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) and [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (Fabric + Expo Development Builds required), and [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (pure JS, works in Expo Go and Development Builds).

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

# React Native (Expo CNG): React Native Reusables (auto-includes NativeWind) + Ky
zealakit create mobile -t react-native --ui react-native-reusables -w oxc,kyjs -y
```
