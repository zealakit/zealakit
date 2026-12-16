# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Лёгкий мультиязычный генератор проектов и архитектурные ограничения для AI-агентов и разработчиков.**

Выберите шаблон, добавьте только нужные модули и получите самостоятельный репозиторий с зависимостями, скриптами и чёткими правилами для агентов — без фоновых демонов, лишних workspace-манифестов и конфликтов с вашими AI-инструментами.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Важно** Zealakit — вспомогательный инструмент генерации и архитектурных правил, и качество результатов, создаваемых ИИ, по-прежнему сильно зависит от выбранной модели и глубины рассуждений. Ручная проверка человеком остаётся обязательной перед использованием или выпуском сгенерированного кода, архитектурных решений и зависимостей; перед внедрением командам также стоит оценить, соответствует ли структура каталогов и соглашения Zealakit их текущей кодовой базе и инженерным стандартам.

---

## Install

```bash
npm install --global zealakit@beta
```

Или запускайте по требованию без глобальной установки:

```bash
npx zealakit@beta create
```

Требуется **Node.js 22.12+** (требования к инструментам Go, Python и Rust см. в [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md)).

---

## Quick start

### With your AI coding assistant

1. Установите глобально (`npm install --global zealakit@beta`) или подключите MCP (`zealakit mcp --root .`).
2. Опишите задачу простым языком:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

См. [Шаблоны промптов](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ru-RU.md) с готовыми шаблонами промптов для SPA, full-stack приложений, monorepo, desktop (Tauri v2), backend API, Python AI/данных и Rust CLI.

### With the CLI

```bash
zealakit create                              # интерактивный мастер
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # предпросмотр изменений перед применением
zealakit check                               # проверка структуры, навыков, i18n и .env
```

После генерации запустите приложение самостоятельно внутри `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Уточнение (`grill-me`):** Если запрос недостаточно детальный, агент задаёт 3–4 коротких вопроса с вариантами ответа (включая выбор UI-кита, по умолчанию **Zealakit Headless `@zealakit/*`**) вместо молчаливых догадок.
2. **Согласование архитектуры (`system-design`):** Перед созданием файлов агент показывает компактную таблицу **System Design & Tech Stack** и ждёт вашего подтверждения в один шаг.
3. **Чистая генерация:** Проекты создаются в отдельной директории `<project-name>/` (с `pnpm`, рабочими значениями `.env`, `.env.example` только с ключами, настроенным i18n/layout и изолированными `.agents/skills/*`). Несвязанные проекты в одном чате остаются изолированными.
4. **Статическая проверка:** Перед завершением агент запускает `zealakit check`, проверяет `.agents/skills/*` и выполняет `oxlint --deny-warnings`, `oxfmt --check`, `typecheck` и `build`, оставляя запуск и тестирование приложения вам.

---

## Commands

Основные команды CLI (полный список флагов, стеков, команд Lighthouse `skill`/`tools` и примеров см. в [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) и [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md)):

- `zealakit create [name]` — генерация одиночных репозиториев или `--stack` (`monorepo` / `polyrepo`) с поддержкой `--dry-run` и `--json`
- `zealakit add <recipes...>` — безопасное добавление новых рецептов в существующий проект
- `zealakit check` / `doctor` / `outdated` — аудит структуры, навыков, `.env`, зависимостей и инструментов
- `zealakit skill` / `tools` / `info` — управление встроенными навыками, внешними инструментами Lighthouse и метаданными реестра

---

## Configuration

Каждый сгенерированный проект сохраняет `kitVersion`, `template`, `recipes` и `createdAt` в `zealakit.json` (где `$schema` указывает на `./node_modules/zealakit/schema/zealakit.schema.json` при локальной установке или URL для конкретной `kitVersion`). Глобальные и локальные настройки CLI (`pm`, `git`, `install`) загружаются из `~/.config/zealakit/config.json`, `./zealakit.config.json` или `--config <file>` — см. [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md), [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) и [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md).

---

## Exit codes

`0` = успех / отмена · `1` = внутренняя ошибка · `2` = неверные аргументы · `3` = ошибка валидации или `zealakit check`. См. [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) и [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md).

---

## Limitations & sizing guidance

- **Не автономный конструктор приложений в один клик:** Zealakit обеспечивает чистую структуру, базовую обвязку и проверки, но качество результата сильно зависит от предоставленного бизнес-контекста, а ответы AI-агентов могут различаться в зависимости от модели и глубины рассуждений.
- **Описывайте реальный домен и масштаб:** Указывайте фактические бизнес-процессы, текущую и ожидаемую нагрузку (прототип/внутренний инструмент или высоконагруженная многопользовательская система). Чёткий контекст предотвращает как **over-engineering** (лишнюю сложность и расходы на инфраструктуру), так и **under-sizing** (упрощения, которые сложно масштабировать позже).

---

## FAQs

**Устанавливает ли Zealakit зависимости или запускает приложение автоматически?** В интерактивном режиме CLI спрашивает перед установкой; с `-y` или `--json` установка пропускается, если не передан `--install`. Агенты выполняют статические проверки и сборку и передают вам точную команду запуска (`pnpm dev` и т.д.).

**Привязывает ли Zealakit к своему runtime или перезаписывает правила редактора?** Нет. Сгенерированные проекты не имеют runtime-зависимости от Zealakit, и Zealakit никогда не изменяет `.claude/`, `.cursor/rules/` или другие конфигурации инструментов.

**Можно ли выбрать несколько линтеров, библиотек состояния или UI-китов?** Взаимоисключающие категории допускают только один выбор (`oxc`, `biome`, `eslint`; UI-киты; библиотеки состояния). Неисключающие рецепты (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) свободно комбинируются.

**Поддерживает ли Zealakit monorepo и мультиязычные стеки?** Да — используйте `--stack web=next,api=hono` (по умолчанию `monorepo` на базе `pnpm` workspaces с опцией `--turbo`, или `--mode polyrepo` для отдельных репозиториев Node/Go/Python/Rust).

---

## License

- **Core CLI, скаффолдер, схемы и `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (см. [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — свободное коммерческое использование и вклад сообщества по разделу 5, явная патентная лицензия с прекращением при патентных исках, требование атрибуции/указания изменений и непередача прав на товарные знаки (`zealakit skill install` / `add` копирует markdown-инструкции Apache-2.0 в `.agents/skills/`). Для контрибьюций требуется подпись [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Стартовые шаблоны (`templates/`) и рецепты (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)), чтобы сгенерированные проекты не несли обязательств `NOTICE` из Apache-2.0.

Исходный код: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
