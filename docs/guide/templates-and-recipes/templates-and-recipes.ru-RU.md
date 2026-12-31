# Templates и recipes Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Каталог **31 templates**, **96 recipes** и примеров стеков в **5 экосистемах** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web и Node (`templates/node/`)

| ID                   | Тип       | Стек                                 | Dev / Check      |
| -------------------- | ---------- | ------------------------------------- | ---------------- |
| `vite-react`         | Клиент     | Vite 8 + React 19 + TypeScript        | `pnpm dev`       |
| `vite-vue`           | Клиент     | Vite 8 + Vue + TypeScript             | `pnpm dev`       |
| `vite-svelte`        | Клиент     | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`       |
| `astro-react-client` | Клиент/SSG | Astro + React islands + TypeScript    | `pnpm dev`       |
| `astro-react-hybrid` | Гибрид     | Astro + React SSR / Actions / ORM     | `pnpm dev`       |
| `next`               | Гибрид     | Next.js App Router + TypeScript       | `pnpm dev`       |
| `nuxt`               | Гибрид     | Nuxt + TypeScript (Node 22.22+)       | `pnpm dev`       |
| `nest`               | Сервер     | NestJS + TypeScript                   | `pnpm start:dev` |
| `hono`               | Сервер     | Hono + TypeScript                     | `pnpm dev`       |

### Go (`templates/go/`)

| ID              | Тип   | Стек                         | Dev / Check |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | Сервер | Go HTTP API (stdlib)          | `make run`  |
| `gin-api`       | Сервер | Go HTTP API (Gin)             | `make run`  |
| `stdlib-worker` | Инфра  | Фоновый worker Go (stdlib) | `make run`  |

### Python (`templates/python/`)

| ID | Тип | Стек | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Сервер | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Инфра | asyncio worker Python (uv) | `uv run python -m app.main` |
| `analytics` | Инфра | Конвейер Python ETL / аналитики (uv) | `uv run python -m app.main` |
| `ai-rag` | Сервер | Workflow Python AI / RAG (uv) | `uv run python -m app.main` |
| `ai-agent` | Сервер | Python AI agent и вызов tools (uv) | `uv run python -m app.main` |
| `ml-inference` | Сервер | Табличный / пакетный inference Python (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Тип | Стек | Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | Сервер | HTTP / realtime-сервис Rust (Axum, по умолчанию) | `cargo run` |
| `actix-api` | Сервер | Высоконагруженный HTTP-сервис Rust (Actix Web) | `cargo run` |
| `cli-worker` | Инфра | CLI и локальный worker Rust | `cargo run` |
| `file-io` | Инфра | Файловый/потоковый I/O Rust с ограниченной памятью | `cargo test` |
| `wasm-core` | Инфра | Ядро Rust WebAssembly и кросс-целей | `cargo test` |
| `tauri-app` | Клиент | Desktop Rust Tauri v2 + React/Vite 8 | `pnpm tauri:dev` |
| `gpui-app` | Клиент | Нативное GPU desktop-приложение Rust (GPUI, opt-in pre-1.0) | `cargo run` |
| `embedded-mcu` | Инфра | MCU Rust `no_std` (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Инфра | Rust ESP32 (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Инфра | Edge/gateway Linux на Rust `std` (порты и адаптеры) | `cargo test` |

### Мобильные и игровые (`templates/node/`, `templates/game/`)

| ID | Тип | Стек | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Мобильный | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Игра | Godot 4 только с текстом (`game/project.godot`, `game/core/l10n.gd`, строчные `en-us`/`vi-vn` `.po`/`.pot` с доменами `msgctxt`) | `godot --path game` |
| `bloom` | Игра | Bloom Engine + TS (`~0.4.16`, чистые `src/sim/` + `src/core/l10n/`, разбитые пространства имён `en-us`/`vi-vn`, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Граница пространств имён локализации:** На FE (`en`/`vi` или строчный BCP 47) и `scope: game` (канонический строчный BCP 47, например `en-us`, `vi-vn`) держите `field` (метки форм, заполнители, заголовки столбцов, метки фильтров/атрибутов/характеристик) отдельно от `common` (общие примитивы разных поверхностей: хром приложения/бренда, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (глаголы/кнопки), `message` (ошибки/тосты/уведомления) и только игровых `status` / `dialogue`. Не сваливайте `field` в `common` (создавайте `field` по мере необходимости без пустых заглушек `.gitkeep`). На `godot` и `bloom` `zealakit check` обеспечивает Git LFS только для двоичных файлов, действительность манифеста и правила ключей локали по умолчанию.

---

## Recipes

Выберите **не больше одного** recipe на исключительную категорию (линтер, состояние, UI kit, HTTP-клиент, ORM). Неисключительные recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) сочетаются свободно. `client-shared-pieces` автоматический на Vite, Astro, Next и Nuxt; `zealakit-rn-foundation` автоматический на `react-native`.

| Recipe | Категория | Templates | Добавляет |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Линтер | Все Node | Oxlint + Oxfmt (по умолчанию), Biome или плоская конфигурация ESLint |
| `zustand` / `pinia` / `nanostores` | Состояние | React/Next/Astro/RN · Vue/Nuxt · Весь web | Настройка store + пример |
| `hookform-zod` / `vee-validate-zod` | Формы | React/Next/Astro/RN · Vue/Nuxt | Проверка форм + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | Преднастроенный HTTP-клиент |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | Настройка UI kit |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + Vue UI kit |
| `react-native-reusables` | UI (мобильный) | `react-native` | Примитивы RN + семантические токены (автоматически включает `nativewind`) |
| `tailwindcss` / `unocss` / `sass` | CSS | Клиент и гибрид Node | Конвейер стилей (`tailwindcss` подключает Vite/PostCSS) |
| `nativewind` | CSS (мобильный) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Документация / тестирование | Vite, Astro, Next, Nuxt | Storybook или Vitest + Testing Library |
| `tanstack-query` | Загрузка данных | Vite React/Vue/Svelte, Next, Nuxt, RN | Провайдер запросов + пример hook |
| `docs` / `docs-go` / `docs-python` | Документация | Node / Go / Python | Workflow README, готовый для агента (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Маршруты auth, JWT/session, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Хеширование паролей, JWT, guards `CurrentUser` |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, гибрид Astro | Подключение ORM + skill (SQLite `data/app.db` по умолчанию) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | БД и кэш (Go) | Go | Драйверы, встроенные миграции, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Данные (Python) | Python | SQLAlchemy 2, миграции Alembic, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Асинхронный пул Postgres/SQLite или SeaORM + Compose |
| `docker*` | Инфра | Node / Go / Python / Rust | Многоэтапный `Dockerfile` без root + `.dockerignore` |
| `tauri-shell` | Инфра | Клиент и гибрид Node | Оболочка Tauri v2 (`src-tauri/`, мост к desktop) |
| `lodash` | Утилиты (opt-in) | Клиент, гибрид, сервер, мобильный Node | Вспомогательные функции в `utils/common.ts` через `utils/index.ts` |
| `zealakit-rn-foundation` | Утилиты (по умолчанию) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, keyboard) |
| `react-native-compat` | Документация (opt-in) | `react-native` | Руководство Native/Expo Go/New Arch + skill RN Directory (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 отдельных примитивов |
| `xyflow` / `tanstack-charts` / `unovis` | Визуализация (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Инкапсулированные обёртки `components/{diagrams,charts}/` (таблицы остаются `@zealakit/datagrid`) |

> **Примечания:** ORM внутри гибрида Next/Nuxt/Astro подходит небольшим приложениям; для production API используйте отдельный backend (`hono`, `nest`, `gin-api`, `fastapi-api`). При использовании `shadcn-ui`, `shadcn-vue`, `antd`, `mui` или `nuxt-ui` для стандартной визуализации предпочитайте их встроенные графики. Справочные заметки по мобильным библиотекам, которые не входят в комплект: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) (чистый JS / Expo Go).

---

## Примеры

```bash
# React SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Full-stack pnpm monorepo (dedicated shop/ directory)
zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y

# Cross-ecosystem polyrepo (shop-web/ + shop-api/)
zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y

# React Native (Expo CNG): Reusables (auto-includes NativeWind) + Ky
zealakit create mobile -t react-native --ui react-native-reusables -w oxc,kyjs -y

# Game: Godot 4 or Bloom Engine
zealakit create my-game -t godot -y
zealakit create my-bloom -t bloom -w oxc -y
```
