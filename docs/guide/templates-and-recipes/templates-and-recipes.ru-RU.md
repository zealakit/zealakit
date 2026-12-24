# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Полный каталог встроенных шаблонов, рецептов, стеков и примеров.

## Templates

| ID | Тип | Стек | Команда Dev / Check |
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
| `rust-gpui-app` | Client | Нативное GPU-десктоп приложение на Rust (GPUI, opt-in до 1.0) | `cargo run` |
| `rust-embedded-mcu` | Infra | Базовый шаблон MCU `no_std` на Rust (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `rust-esp-app` | Infra | Базовый шаблон ESP32 на Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `rust-edge-linux` | Infra | Базовый шаблон Linux edge/gateway `std` на Rust (порты и адаптеры) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |

---

## Recipes

Выбирайте **не более одного** рецепта в каждой взаимоисключающей категории (линтер, управление состоянием, UI-кит, HTTP-клиент, ORM).

Невзаимоисключающие рецепты (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) свободно комбинируются с совместимыми шаблонами. `client-shared-pieces` добавляется автоматически в Vite, Astro, Next и Nuxt; `zealakit-rn-foundation` добавляется автоматически в `react-native`.

| Recipe | Категория | Шаблоны | Что добавляет |
| --- | --- | --- | --- |
| `oxc` | Linter | Все Node-шаблоны | Oxlint + Oxfmt (линтер по умолчанию / рекомендуемый для Node) |
| `biome` | Linter | Все Node-шаблоны | Скрипты lint + format |
| `eslint` | Linter | Все Node-шаблоны | Плоская конфигурация ESLint |
| `zustand` | State | Vite React, Astro, Next, React Native | Пример хранилища Zustand |
| `pinia` | State | Vite Vue, Nuxt | Пример хранилища Pinia |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Пример Nanostores |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Клиент Ky |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Клиент Axios |
| `antd` | UI | Vite React, Astro, Next | Настройка Ant Design |
| `mui` | UI | Vite React, Astro, Next | Настройка MUI |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | Доступные RN-примитивы + семантические токены (автоматически включает `nativewind`) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Конфигурация + скрипты Storybook |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Рабочий процесс README для агентов (навык `repo-docs`) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, пример теста |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + пример хука |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Сервер + клиент + обработчик маршрутов Better Auth |
| `nest-auth` | Auth | Nest | Эндпоинт входа с JWT + guard для bearer-токена |
| `rust-auth` | Auth | `rust-axum-api`, `rust-actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | Многоэтапный non-root `Dockerfile` + `.dockerignore` (`compose.yaml` только при наличии БД/Redis) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Оболочка Tauri v2 для десктопа (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | Интеграция ORM + навык агента (по умолчанию SQLite `data/app.db`) |
| `postgres` / `mysql` / `mongodb` | Database | Go-шаблоны | Драйвер pgx / MySQL / MongoDB v2 |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Go-шаблоны | Встроенные SQL-миграции, `sqlc.yaml` или `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Python-шаблоны | SQLAlchemy 2, миграции Alembic или `psycopg` |
| `sqlx` / `sea-orm` | ORM | `rust-axum-api`, `rust-actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/стилизация (`tailwindcss` автоматически подключает `@tailwindcss/vite` или `@tailwindcss/postcss` + `@import "tailwindcss";`) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Вспомогательные функции в `utils/common.ts`, реэкспортируемые через `utils/index.ts` |
| `react-native-compat` | Документация (opt-in) | `react-native` | Руководство по совместимости native/Expo Go/New Arch без зависимостей (`zealakit deps check --rn-compat`) |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (корневая обёртка `<OverlayProvider>`, мост WebView, клавиатура, измерения, viewport, озвучивание для доступности, состояние приложения) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 headless-примитивов + `ui-engine` + иконки Lucide) + 15 отдельных рецептов `-w`/`add` |
| `xyflow` / `tanstack-charts` / `unovis` | Визуализация (опционально) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Инкапсулированные обёртки в `components/diagrams/` и `components/charts/`, SSR/client-границы и гайдлайны (таблицы остаются на `@zealakit/datagrid`) |

> **Примечание для Hybrid:** ORM в Next, Nuxt или Astro hybrid подходит для небольших приложений; для продакшен-API предпочтительнее выделенный бэкенд (`hono`, `nest`, `gin-api`, `fastapi-api`). **Примечание по маршрутизации визуализации:** При использовании `shadcn-ui`, `shadcn-vue` (обёртка над Unovis), `antd`, `mui` или `nuxt-ui` отдавайте предпочтение их официальным графикам для стандартных диаграмм и подключайте `tanstack-charts` или `unovis` через `-w` / `zealakit add` только ради кросс-фреймворк согласованности, headless/кастомного UI (`zealakit-headless-kit` / `Zealestial UI`) или специализированных визуализаций. **Справочные заметки по rich-text, Markdown и календарю для мобильных приложений (только документация, не входят в комплект):** см. [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) и [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (требуются Fabric + Expo Development Builds), а также [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (чистый JS, работает в Expo Go и Development Builds).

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
