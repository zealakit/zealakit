# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Catalogue complet des modèles, recettes, stacks et exemples inclus.

## Templates

| ID | Type | Stack | Commande Dev / Check |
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
| `rust-gpui-app` | Client | Application bureau GPU native Rust (GPUI, opt-in pré-1.0) | `cargo run` |
| `rust-embedded-mcu` | Infra | Base MCU `no_std` Rust (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `rust-esp-app` | Infra | Base ESP32 Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `rust-edge-linux` | Infra | Base passerelle/edge Linux `std` Rust (ports et adaptateurs) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |

---

## Recipes

Choisissez **au maximum une** recette par catégorie exclusive (linter, state, UI kit, HTTP client, ORM).

Les recettes non exclusives (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) se combinent librement avec les modèles compatibles. `client-shared-pieces` est ajouté automatiquement sur Vite, Astro, Next et Nuxt ; `zealakit-rn-foundation` est ajouté automatiquement sur `react-native`.

| Recipe | Catégorie | Modèles | Ajoute |
| --- | --- | --- | --- |
| `oxc` | Linter | Tous les modèles Node | Oxlint + Oxfmt (linter Node par défaut / recommandé) |
| `biome` | Linter | Tous les modèles Node | Scripts lint + format |
| `eslint` | Linter | Tous les modèles Node | Configuration ESLint flat |
| `zustand` | State | Vite React, Astro, Next, React Native | Exemple de store Zustand |
| `pinia` | State | Vite Vue, Nuxt | Exemple de store Pinia |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Exemple Nanostores |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Client Ky |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Client Axios |
| `antd` | UI | Vite React, Astro, Next | Configuration Ant Design |
| `mui` | UI | Vite React, Astro, Next | Configuration MUI |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | Primitives RN accessibles + jetons sémantiques (inclut `nativewind` automatiquement) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Configuration + scripts Storybook |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Flux de travail README prêt pour les agents (skill `repo-docs`) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, exemple de test |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + exemple de hook |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Serveur + client + gestionnaire de routes Better Auth |
| `nest-auth` | Auth | Nest | Point de terminaison de connexion JWT + guard bearer-token |
| `rust-auth` | Auth | `rust-axum-api`, `rust-actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | `Dockerfile` multi-stage non-root + `.dockerignore` (`compose.yaml` uniquement lorsqu'une DB/Redis existe) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Shell de bureau Tauri v2 (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | Intégration ORM + skill d'agent (SQLite `data/app.db` par défaut) |
| `postgres` / `mysql` / `mongodb` | Database | Modèles Go | Pilote pgx / MySQL / MongoDB v2 |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Modèles Go | Migrations SQL intégrées, `sqlc.yaml` ou `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Modèles Python | SQLAlchemy 2, migrations Alembic ou `psycopg` |
| `sqlx` / `sea-orm` | ORM | `rust-axum-api`, `rust-actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/styles (`tailwindcss` configure automatiquement `@tailwindcss/vite` ou `@tailwindcss/postcss` + `@import "tailwindcss";`) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Helpers dans `utils/common.ts`, réexportés via `utils/index.ts` |
| `react-native-compat` | Documentation (opt-in) | `react-native` | Guide compatibilité native/Expo Go/New Arch sans dépendance (`zealakit deps check --rn-compat`) |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (wrapper racine `<OverlayProvider>`, pont WebView, clavier, mesures, viewport, annonceur d'accessibilité, état de l'application) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit` : 10 primitives headless + `ui-engine` + icônes Lucide) + 15 recettes `-w`/`add` dédiées |
| `xyflow` / `tanstack-charts` / `unovis` | Visualisation (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Wrappers encapsulés dans `components/diagrams/` et `components/charts/`, frontières SSR/client et garde-fous (tableaux via `@zealakit/datagrid`) |

> **Avertissement Hybrid :** L'ORM sur Next, Nuxt ou Astro hybrid convient aux petites applications ; préférez un backend dédié (`hono`, `nest`, `gin-api`, `fastapi-api`) pour les API de production. **Note de routage de visualisation :** Avec `shadcn-ui`, `shadcn-vue` (encapsule Unovis), `antd`, `mui` ou `nuxt-ui`, préférez leurs solutions de graphiques officielles pour les graphiques standards et n'ajoutez `tanstack-charts` ou `unovis` via `-w` / `zealakit add` que pour une cohérence multi-framework, une UI headless/personnalisée (`zealakit-headless-kit` / `Zealestial UI`) ou des visualisations spécialisées. **Notes de référence rich-text, Markdown et calendrier sur mobile (documentation uniquement, non inclus) :** voir [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) et [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (Fabric + Expo Development Builds requis), ainsi que [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (JS pur, fonctionne dans Expo Go et Development Builds).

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
