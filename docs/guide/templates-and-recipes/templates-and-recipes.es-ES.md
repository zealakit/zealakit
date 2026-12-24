# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Catálogo completo de plantillas, recetas, stacks y ejemplos incluidos.

## Templates

| ID | Tipo | Stack | Comando Dev / Check |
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
| `rust-gpui-app` | Client | App de escritorio GPU nativa en Rust (GPUI, opt-in pre-1.0) | `cargo run` |
| `rust-embedded-mcu` | Infra | Base MCU `no_std` en Rust (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `rust-esp-app` | Infra | Base ESP32 en Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `rust-edge-linux` | Infra | Base Linux edge/gateway `std` en Rust (puertos y adaptadores) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |

---

## Recipes

Elige **como máximo una** receta por cada categoría excluyente (linter, state, UI kit, HTTP client, ORM).

Las recetas no excluyentes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) se combinan libremente con plantillas compatibles. `client-shared-pieces` se añade automáticamente en Vite, Astro, Next y Nuxt; `zealakit-rn-foundation` se añade automáticamente en `react-native`.

| Recipe | Categoría | Plantillas | Añade |
| --- | --- | --- | --- |
| `oxc` | Linter | Todas las plantillas Node | Oxlint + Oxfmt (linter de Node por defecto / recomendado) |
| `biome` | Linter | Todas las plantillas Node | Scripts de lint + format |
| `eslint` | Linter | Todas las plantillas Node | Configuración plana de ESLint |
| `zustand` | State | Vite React, Astro, Next, React Native | Ejemplo de store con Zustand |
| `pinia` | State | Vite Vue, Nuxt | Ejemplo de store con Pinia |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Ejemplo de Nanostores |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Cliente Ky |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Cliente Axios |
| `antd` | UI | Vite React, Astro, Next | Configuración de Ant Design |
| `mui` | UI | Vite React, Astro, Next | Configuración de MUI |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | Primitivos RN accesibles + tokens semánticos (incluye `nativewind` automáticamente) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Configuración + scripts de Storybook |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Flujo de trabajo de README listo para agentes (skill `repo-docs`) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, prueba de ejemplo |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + hook de ejemplo |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Servidor + cliente + manejador de rutas de Better Auth |
| `nest-auth` | Auth | Nest | Endpoint de inicio de sesión JWT + guard de bearer-token |
| `rust-auth` | Auth | `rust-axum-api`, `rust-actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | `Dockerfile` multi-stage non-root + `.dockerignore` (`compose.yaml` solo cuando existe DB/Redis) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Shell de escritorio Tauri v2 (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | Integración ORM + skill de agente (SQLite `data/app.db` por defecto) |
| `postgres` / `mysql` / `mongodb` | Database | Plantillas Go | Driver pgx / MySQL / MongoDB v2 |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Plantillas Go | Migraciones SQL integradas, `sqlc.yaml` o `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Plantillas Python | SQLAlchemy 2, migraciones con Alembic o `psycopg` |
| `sqlx` / `sea-orm` | ORM | `rust-axum-api`, `rust-actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/estilos (`tailwindcss` configura automáticamente `@tailwindcss/vite` o `@tailwindcss/postcss` + `@import "tailwindcss";`) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Helpers en `utils/common.ts`, reexportados mediante `utils/index.ts` |
| `react-native-compat` | Documentación (opt-in) | `react-native` | Guía sin dependencias de compatibilidad nativa/Expo Go/New Arch (`zealakit deps check --rn-compat`) |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (wrapper raíz `<OverlayProvider>`, puente WebView, teclado, mediciones, viewport, anunciador de accesibilidad, estado de la app) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 primitivas headless + `ui-engine` + iconos Lucide) + 15 recetas individuales `-w`/`add` |
| `xyflow` / `tanstack-charts` / `unovis` | Visualización (opcional) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Wrappers encapsulados en `components/diagrams/` y `components/charts/`, límites SSR/cliente y guardrails (las tablas siguen en `@zealakit/datagrid`) |

> **Advertencia sobre Hybrid:** ORM en Next, Nuxt o Astro hybrid encaja en aplicaciones pequeñas; prefiere un backend dedicado (`hono`, `nest`, `gin-api`, `fastapi-api`) para APIs de producción. **Nota de enrutamiento de visualización:** Al usar `shadcn-ui`, `shadcn-vue` (envuelve Unovis), `antd`, `mui` o `nuxt-ui`, prefiere sus soluciones oficiales de gráficos para gráficos estándar y opta por `tanstack-charts` o `unovis` mediante `-w` / `zealakit add` solo para consistencia entre frameworks, UI headless/personalizada (`zealakit-headless-kit` / `Zealestial UI`) o visualizaciones especializadas. **Notas de referencia de rich-text, Markdown y calendario para móvil (solo documentación, no incluido):** consulta [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) y [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (requiere Fabric + Expo Development Builds), y [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (JS puro, funciona en Expo Go y Development Builds).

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
