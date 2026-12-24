# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Vollständiger Katalog der mitgelieferten Templates, Recipes, Stacks und Beispiele.

## Templates

| ID | Typ | Stack | Dev- / Check-Befehl |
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
| `python-worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `py-analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `py-ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `py-ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `py-ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |
| `rust-file-io` | Infra | Rust bounded-memory file/stream I/O | `cargo test` |
| `rust-cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `rust-axum-api` | Server | Rust HTTP / realtime service (Axum, default) | `cargo run` |
| `rust-actix-api` | Server | Rust high-throughput HTTP service (Actix Web) | `cargo run` |
| `rust-wasm-core` | Infra | Rust WebAssembly & cross-target core | `cargo test` |
| `rust-tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `rust-gpui-app` | Client | Native Rust-GPU-Desktop-App (GPUI, opt-in vor 1.0) | `cargo run` |
| `rust-embedded-mcu` | Infra | Rust `no_std`-MCU-Basis (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `rust-esp-app` | Infra | Rust-ESP32-Basis (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `rust-edge-linux` | Infra | Rust `std` Linux-Edge/Gateway-Basis (Ports & Adapter) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |

---

## Recipes

Wähle **höchstens ein** Recipe pro exklusiver Kategorie (Linter, State, UI-Kit, HTTP-Client, ORM).

Nicht-exklusive Recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) lassen sich frei mit kompatiblen Templates kombinieren. `client-shared-pieces` wird bei Vite, Astro, Next und Nuxt automatisch hinzugefügt; `zealakit-rn-foundation` wird bei `react-native` automatisch hinzugefügt.

| Recipe | Kategorie | Templates | Fügt hinzu |
| --- | --- | --- | --- |
| `oxc` | Linter | Alle Node-Templates | Oxlint + Oxfmt (Standard- / empfohlener Node-Linter) |
| `biome` | Linter | Alle Node-Templates | Lint- + Format-Skripte |
| `eslint` | Linter | Alle Node-Templates | ESLint Flat Config |
| `zustand` | State | Vite React, Astro, Next, React Native | Zustand-Store-Beispiel |
| `pinia` | State | Vite Vue, Nuxt | Pinia-Store-Beispiel |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Nanostores-Beispiel |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Ky-Client |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Axios-Client |
| `antd` | UI | Vite React, Astro, Next | Ant-Design-Setup |
| `mui` | UI | Vite React, Astro, Next | MUI-Setup |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | Barrierefreie RN-Primitives + semantische Tokens (fügt `nativewind` automatisch hinzu) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Storybook-Konfiguration + Skripte |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Agent-fähiger README-Workflow (`repo-docs`-Skill) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, Beispieltest |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query-Provider + Beispiel-Hook |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Better-Auth-Server + -Client + Route-Handler |
| `nest-auth` | Auth | Nest | JWT-Login-Endpunkt + Bearer-Token-Guard |
| `rust-auth` | Auth | `rust-axum-api`, `rust-actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | Multi-Stage-Non-Root-`Dockerfile` + `.dockerignore` (`compose.yaml` nur bei vorhandener DB/Redis) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Tauri-v2-Desktop-Shell (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | ORM-Anbindung + Agent-Skill (Standard: SQLite `data/app.db`) |
| `postgres` / `mysql` / `mongodb` | Database | Go-Templates | pgx- / MySQL- / MongoDB-v2-Treiber |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Go-Templates | Eingebettete SQL-Migrationen, `sqlc.yaml` oder `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Python-Templates | SQLAlchemy 2, Alembic-Migrationen oder `psycopg` |
| `sqlx` / `sea-orm` | ORM | `rust-axum-api`, `rust-actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/Styling (`tailwindcss` bindet automatisch `@tailwindcss/vite` oder `@tailwindcss/postcss` + `@import "tailwindcss";` ein) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Hilfsfunktionen in `utils/common.ts`, re-exportiert über `utils/index.ts` |
| `react-native-compat` | Dokumentation (opt-in) | `react-native` | Abhängigkeitsfreier Leitfaden für native/Expo Go/New Arch-Kompatibilität (`zealakit deps check --rn-compat`) |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (Root-Wrapper `<OverlayProvider>`, WebView-Bridge, Tastatur, Messungen, Viewport, Barrierefreiheits-Ansagen, App-Status) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 Headless-Primitives + `ui-engine` + Lucide-Icons) + 15 einzelne `-w`/`add`-Recipes |
| `xyflow` / `tanstack-charts` / `unovis` | Visualisierung (Opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Gekapselte `components/diagrams/`- & `components/charts/`-Wrapper, SSR-/Client-Grenzen & Guardrails (Tabellen bleiben `@zealakit/datagrid`) |

> **Hinweis zu Hybrid:** ORM auf Next, Nuxt oder Astro hybrid eignet sich für kleinere Apps; für Produktions-APIs empfiehlt sich ein dediziertes Backend (`hono`, `nest`, `gin-api`, `fastapi-api`). **Hinweis zum Visualisierungs-Routing:** Bevorzugen Sie bei `shadcn-ui`, `shadcn-vue` (basiert auf Unovis), `antd`, `mui` oder `nuxt-ui` deren offizielle Chart-Lösungen für Standarddiagramme und fügen Sie `tanstack-charts` oder `unovis` über `-w` / `zealakit add` nur bei Framework-übergreifender Konsistenz, Headless-/Custom-UI (`zealakit-headless-kit` / `Zealestial UI`) oder spezialisierten Visualisierungen hinzu. **Referenzhinweise zu Rich-Text, Markdown und Kalender auf Mobilgeräten (nur Dokumentation, nicht gebündelt):** siehe [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) und [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (Fabric + Expo Development Builds erforderlich) sowie [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (reines JS, funktioniert in Expo Go und Development Builds).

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
