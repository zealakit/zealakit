# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**Статус документа:** Реализован / Исторический (`1.0.0-beta.6` в `feat/ai-agent-compliance-pivot`)  
**Репозиторий:** `zealakit` (корневое рабочее пространство)  
**Базовый коммит:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Целевые вехи:** `1.0.0-beta.6` (перепозиционирование + движок соответствия + усиление безопасности P0/P1) → `1.0.0` (стабильный контракт)  
**Дата:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit в настоящее время функционирует как мультиэкосистемный (Node/TypeScript, Go, Python) генератор каркасов проектов на основе recipe, состоящий из четырех пакетов (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), четырех интерфейсов (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 базовых шаблонов и 43 компонуемых recipe.

Около 5 300 строк кода в `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` и 18 модулях констант, используемых только для discovery, реализуют **Project Discovery** — детерминированный опросник, взвешенный движок оценки шаблонов/recipe и локальное хранилище отзывов сессии, изначально созданные для помощи нетехническим пользователям в выборе стека.

### 1.2 Why Pivot Now

1. **Избыточное сопоставление намерений:** AI-агенты для разработки (Claude Code, Cursor, Codex, OpenCode) уже выводят выбор стека напрямую из контекста репозитория и требований на естественном языке. Поддержка параллельных деревьев опросников, весов оценки и метаданных профилей внутри Zealakit дублирует рассуждения, которые агенты выполняют нативно, создавая при этом большую поверхность (`profiles`, `discovery`, инструмент MCP `recommend`, 16 наборов модульных тестов), замедляющую добавление новых шаблонов и экосистем (обратите внимание, что шаблоны Python сейчас задают `discoverable: false` и не охвачены Discovery).
2. **Чего на самом деле не хватает агентам и командам:** Агентам нужны **детерминированное выполнение и проверяемая структура**, а не мастер рекомендаций:
   - Структурированная инспекция каталога (`info --json`, `list_templates`, `list_recipes`).
   - Обязательный предварительный просмотр dry-run (`plan --json`, `add --dry-run --json`) перед записью на диск.
   - Явный **проверяющий структуры и соответствия** с отказоустойчивым закрытием (`zealakit check` `[NEW]` + обновленный `zealakit doctor`), возвращающий машиночитаемую диагностику (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`), чтобы агенты могли проверять и самостоятельно исправлять сгенерированные проекты в детерминированном цикле (следуя дисциплине рабочих процессов агентов `archify`: выполнение под руководством skill, структурированные JSON-контракты, планирование перед записью и автоматическая структурная верификация).
   - Полноценный пользовательский **Zealakit Agent Skill (`SKILL.md`)**, обучающий агентов точному рабочему процессу inspect → plan → gate → verify → remediate → stop.
3. **Технический долг по усилению безопасности до `1.0.0`:** Полный аудит кодовой базы выявил пробелы P0/P1 в контроле доверия внешних recipe (выполнение сетевых запросов/tar до подтверждения пользователем), ограничении путей MCP `plan`, повышении привилегий `install: true` в `zealakit.config.json`, изоляции адаптеров реестра между экземплярами `createZealakit()`, повреждении массивов/комментариев Python TOML, пробелах безопасности/отката `monitor/server.ts` и паритете CI/схем Python.

### 1.3 Strategic Direction

Перепозиционировать Zealakit как **AI-Agent-First Project Scaffolder & Structure Compliance Tool**, который:

1. **Полностью выводит из эксплуатации `discovery`**, снижая сложность `@zealakit/core` и CLI и ускоряя достижение паритета экосистем (Node, Go, Python).
2. **Выводит структурное соответствие в разряд ключевых возможностей продукта** через `zealakit check` `[NEW]`, обновленный `zealakit doctor` и MCP `check` `[NEW]`.
3. **Поставляет полноценный пользовательский Agent Skill** (`skills/zealakit/SKILL.md` `[NEW]`) вместе с защищенными инструментами MCP и стандартизированными контрактами `--json`.
4. **Сохраняет 100% эргономики ручного CLI для людей** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), все 14 `templates/`, все 43 `recipes/` и весь генерируемый каркас для агентов в проектах (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Контекст:** Вызывается внутри пустого каталога или существующего проекта Zealakit через `zealakit mcp` или shell CLI (`--json`), руководствуясь `skills/zealakit/SKILL.md` `[NEW]`.
- **Сценарий работы:**
  1. **Inspect:** Читает `zealakit.json` (при изменении существующего проекта) или запрашивает `list_templates` / `list_recipes` (MCP) или `zealakit info --json` (CLI) для определения допустимых ID шаблонов, ID recipe, несовместимостей и цепочек `dependsOn`.
  2. **Plan (обязательный dry-run):** Запускает `plan` (MCP) или `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` и проверяет `blockers`, `warnings`, `files`, `packageChanges` и `changes` (diff для `conflict`).
  3. **Gate & Execute:** Переходит к `create` (с `confirm: true`) или `add` (с `dryRun: false`) только тогда, когда `blockers` пуст и намерение пользователя подтверждено. Никогда не передает `--trust-external` или `--overwrite-files` без явного одобрения пользователя.
  4. **Verify:** Запускает `check` (MCP) или `zealakit check --json` (плюс `outdated --json` для существующих проектов) для проверки структуры каталогов, документации агента, символической ссылки `.cursor`, файлов recipe, согласованности манифеста и ключей `.env`.
  5. **Targeted Remediate:** Запускает `zealakit check --fix --json` (или MCP `check` с `fix: true`) для элементов с `autoFixable: true`, либо применяет правки по `fixHint` в `path`, после чего повторно запускает `check --json`.
  6. **Stop:** Останавливается максимум после 2 циклов исправления, при неразрешенных `blockers`, при грязном git-дереве, блокирующем `add`, или при конфликтах измененных пользователем файлов, требующих решения человека.

### 2.2 Persona 2 — Human Developer

- **Контекст:** Запускает `zealakit` интерактивно в терминале или через флаги/скрипты оболочки.
- **Сценарий работы:**
  1. Запускает `zealakit create my-app` и сразу переходит к выбору шаблона/recipe через `@clack/prompts` (без выбора режима Discovery).
  2. Или запускает детерминированные потоки на основе флагов: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api` или внешние recipe (`-w ./local-recipe` / `-w github:org/repo`).
  3. Поддерживает проекты с течением времени с помощью `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` и `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Контекст:** Стандартизирует архитектуру мультирепозиториев или мультиприложений, навыки AI-агентов и актуальность зависимостей в команде.
- **Сценарий работы:**
  1. Добавляет `zealakit check --strict --json` в конвейеры CI/PR, чтобы расхождения в `AGENTS.md`, `.agents/skills/*`, символических ссылках `.cursor`, обязательных файлах recipe, скриптах или ключах `.env.example` приводили к сбою сборки с понятной диагностикой.
  2. Создает общие пресеты компании (`./zealakit.config.json`) и декларативные внешние recipe (`recipe.json`, проверяемый через `zealakit recipe validate`).
  3. Поддерживает зависимости комплекта внутри компании с помощью `pnpm monitor` (`monitor/server.ts`) и использует `zealakit/api` во внутренних порталах разработчиков или скриптах автоматизации.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **Сохранить 100%** | Все 14 шаблонов (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) и все 43 recipe (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **Сохранить и усилить** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, символическая ссылка `.cursor -> .agents`, внедрение `scaffold/agent-entry.md`, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **Сохранить и обновить** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **Сохранить и выровнять** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **Сохранить** | `create` (интерактивный, флаги, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **Добавить (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, инструмент MCP `check`, структурированная диагностика `zealakit.project.check()`, обновленный `doctor`. |
| **Consumer Agent Skill** | **Добавить (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, переименование навыка сопровождающего `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **Обновить** | Проверка доверия внешних recipe, валидация архивов/кэша/Python/Go, ограничение путей MCP и очистка схем, защита `install` в конфигурации, изоляция адаптеров реестра, парсер/редактор Python TOML, безопасность и откат `monitor/`, паритет CI/схем Python. |

### 3.2 Out-of-Scope / Non-Goals

- **Опросники намерений или движки оценки стеков:** Zealakit не задает нетехнические продуктовые вопросы и не ранжирует стеки с помощью взвешенных эвристик.
- **Кодогенерация бизнес-логики приложений на уровне AST:** Recipe применяют наложения (overlays), слияния манифестов и детерминированные преобразования файлов; Zealakit не генерирует доменные модели, маршруты или CRUD-обработчики из схем.
- **Удаленная телеметрия или облачная аналитика:** Никакие данные об использовании, метрики обратной связи или содержимое проектов не отправляются по сети.
- **Произвольный линтинг репозиториев вне Zealakit:** `zealakit check` проверяет репозитории, управляемые `zealakit.json` (v1) или `zealakit-stack.json` (v2); для каталогов без манифеста он корректно сообщает `isZealakitProject: false` (при этом `zealakit doctor` по-прежнему сообщает о состоянии локальной среды выполнения Node/Go/Python).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | AI-агенты выбирают шаблоны/recipe напрямую; удаляется ~5.3k LOC и связность профилей при запуске. | `zealakit info --json` / `zealakit/api` `metadata.*` + рассуждения агента по `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 файлов констант в `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Использовались только опросником Discovery, оценкой и фильтрами Discovery в `info`. | Сохраненные константы: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` в `create`/`info`, `zealakit discovery` | Интерактивный `create` переходит сразу к ручному выбору шаблона/recipe; хранилище отзывов CLI больше не нужно. | `zealakit create` (интерактивно/флаги) и `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | Без `profiles/` у `capabilities` и `projectTypes` нет источника истины; повышает `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | Удаляет избыточный API рекомендаций с состоянием/без состояния; сохраняет `ScaffoldValidationError` и `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 файлов юнит-тестов | Устаревшие артефакты контракта после удаления Discovery. | `schema/check.schema.json` `[NEW]` и обновленные `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`. |

> **Явное примечание о сохранении:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, обнаружение манифестов в `monitor/` (`discoverManifests`) и подсказки UI для ручных запросов (`hint: "Recommended"` в `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) **не** являются частью Project Discovery и остаются нетронутыми.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — Прямой ручной и флаговый `create`:**
  - `zealakit create` в интерактивном режиме переходит напрямую к ручному выбору шаблона/recipe через `@clack/prompts` без выбора режима Discovery.
  - Неинтерактивный режим поддерживает `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json` и `-y/--yes`.
  - _Критерии приемки:_ Запуск `zealakit create --discover` завершается с `ExitCode.USAGE` (`2`), указывая на `zealakit create`; все не связанные с discovery модульные тесты, тесты каркаса и контрактные тесты `create --json` проходят.

- **FR-02 (`P0`) — Инкрементальный `add` и мультиприложенческий `stack`:**
  - `zealakit add <recipes...>` вычисляет diff относительно чистой базы + целевой промежуточной области, по умолчанию сохраняет измененные пользователем файлы (выдавая unified diff), поддерживает `--overwrite-files` (с резервными копиями), `--dry-run`, `--json`, `--force` (при грязном git-дереве) и `--app <name>` для рабочих пространств stack.
  - `zealakit create <name> --stack <spec>` генерирует мультиприложенческие рабочие пространства с корневым `zealakit.json` (`schemaVersion: 2`).
  - _Критерии приемки:_ `create --stack ... --json` наследует разрешенные значения конфигурации по умолчанию и `yes: true`, записывая валидный JSON согласно `schema/stack-result.schema.json`; `applyAddPlan` оборачивает восстановление при откате в `try/catch`, чтобы частичные сбои восстановления никогда не маскировали исходные ошибки.

- **FR-03 (`P1`) — Многоуровневые рабочие процессы `preset` и внешних `recipe`:**
  - `zealakit preset list/save/remove` поддерживает многоуровневую конфигурацию между пользовательской конфигурацией (`$XDG_CONFIG_HOME/zealakit/config.json`) и `./zealakit.config.json`.
  - `zealakit recipe init` поддерживает `--ecosystem <node|go|python>` (отклоняя недопустимые значения вместо тихого отката к `node`), а `zealakit recipe validate` проверяет `recipe.json` по правилам Node, Go и Python.
  - _Критерии приемки:_ `readConfigFile` отличает ошибки прав доступа файловой системы (`EPERM`/`EACCES`) от невалидного JSON; `removePreset` удаляет устаревший `presets.json` только после успешного `writeUserPresets`; принимаются как `defaults.packageManager`, так и `defaults.pm`.

- **FR-04 (`P1`) — Оптимизированные метаданные каталога (`info` v5):**
  - `zealakit info` / `getInfo()` возвращает экосистемы, области видимости (scopes), UI-фреймворки, категории recipe, шаблоны, recipe и правила совместимости в рамках `INFO_SCHEMA_VERSION = 5`, исключая профили Discovery, `projectTypes` и `capabilities`.
  - `getInfo()` кэширует `checkRecipeCompatibility` на время одного вызова вместо повторения 3× синхронных обходов файловой системы `O(T × R)`.
  - _Критерии приемки:_ `zealakit info --json` чисто проходит валидацию по обновленной `schema/info.schema.json`; `zealakit info --discover`, `--project-type` и `--capability` чисто завершаются с `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Целостность каталога шаблонов и recipe:**
  - Все 14 шаблонов (`node`, `go`, `python`), 43 recipe, `overlays/<overlayId>/`, сворачивание `srcDir` (например, `app/` в Nuxt) и `scripts/sync-shared-skills.ts` (`repo-docs`) работают идентично после удаления Discovery.
  - _Критерии приемки:_ `pnpm check:skills` проходит; `inventory.ts`, `copy.ts` и проверки структуры используют единое согласованное правило для `_gitignore` (корневого и вложенного) и `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Надежная документация агентов и движок преобразований:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) обрабатывает переводы строк CRLF и `$`-паттерны (`$&`, `$$`, `$1`) внутри `agent-entry.md` без повреждений и тихих потерь.
  - `stringifyJsonDocument` выводит валидный JSON, когда объекты или массивы содержат `undefined`.
  - _Критерии приемки:_ Модульные тесты проверяют внедрение в `AGENTS.md` с CRLF, буквальное сохранение `$&`/`$1` в `agent-entry.md` и валидный JSON-вывод для свойств/элементов со значением `undefined`.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Детерминированный движок структуры и соответствия (`zealakit check` `[NEW]`):**
  - Предоставляет команду CLI `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) и основной движок (`packages/core/src/project/check.ts` `[NEW]`, доступный через `zealakit.project.check()`).
  - Оценивает соответствие по `zealakit.json` (v1) или `zealakit-stack.json` (v2) и метаданным шаблона/recipe по пяти категориям:
    1. **`manifest`:** валидность `zealakit.json` / `zealakit-stack.json`, известные ID шаблонов/recipe, актуальность версии комплекта, фиксация SHA внешних recipe.
    2. **`layout`:** отсутствие утекших мета-каталогов комплекта (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), соблюдение сворачивания `srcDir` (отсутствие лишнего `src/` в `nuxt`), наличие файлов шаблона/recipe (нормализация `_gitignore` → `.gitignore`), отсутствие символических ссылок, выходящих за пределы realpath проекта, и любые необязательные декларативные `StructureRuleSet`, объявленные в шаблоне/recipe.
    3. **`agent-skills`:** валидность каталога `.agents/`, относительная символическая ссылка `.cursor`, указывающая буквально на `.agents` внутри корня, наличие `AGENTS.md`/`CLAUDE.md`, наличие содержимого `scaffold/agent-entry.md` каждого примененного recipe внутри `AGENTS.md`/`CLAUDE.md`, наличие `.agents/skills/<name>/SKILL.md` каждого шаблона/recipe, а также профиль `repo-docs` + `scripts/check-docs.mjs` при применении `docs`/`docs-go`/`docs-python`.
    4. **`dependencies`:** наличие файла манифеста (`package.json`, `go.mod`, `pyproject.toml`), объявленных пакетов/модулей и скриптов, требуемых примененными recipe, и состояние установки (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** наличие `.env.example` (когда recipe создают секции env), проверка существования `.env` и совпадение ключей между `.env.example` и `.env`.
  - _Критерии приемки:_ Выполняется в режиме только для чтения и офлайн за < 200 мс на типичных проектах без создания временной копии; никогда не выбрасывает исключения на нечитаемых файлах или некорректных манифестах; поддерживает рабочие пространства stack (`--app <name>` или все участники).

- **FR-08 (`P0`) — Практичный JSON-контракт `StructureDiagnostic` и режим `--strict`:**
  - `zealakit check --json` выводит проверенную по схеме обертку (`schema/check.schema.json` `[NEW]`), содержащую `summary` (`errors`, `warnings`, `info`, `autoFixable`) и `diagnostics: StructureDiagnostic[]`, где каждый элемент включает `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` и `autoFixable`.
  - Коды выхода: `0` при нулевом количестве диагностик `error` (и нулевом количестве `warn` при `--strict`); `3` при наличии любого `error` (или любого `warn` при `--strict`); `2` для ошибок использования; `1` для внутренних сбоев.
  - _Критерии приемки:_ Проверено по `schema/check.schema.json` `[NEW]` для фикстур Node, Go, Python и stack в `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Безопасное автоматическое исправление структуры (`--fix`):**
  - `zealakit check --fix` исправляет строго структурные дефекты с `autoFixable: true`: пересоздание символических ссылок `.cursor -> .agents`, повторное добавление отсутствующих секций `agent-entry.md` в `AGENTS.md`/`CLAUDE.md`, восстановление отсутствующих файлов `.agents/skills/*` из комплекта и копирование отсутствующего `scripts/check-docs.mjs`.
  - `--fix` никогда не перезаписывает исходный код пользователя, `.env` или `package.json`/`go.mod`/`pyproject.toml`, и отклоняет грязные git-деревья, если не передан `--force`.
  - _Критерии приемки:_ Возвращает `appliedFixes` в JSON-выводе и чисто пересчитывает диагностику после применения исправлений.

- **FR-10 (`P1`) — Обновленный `zealakit doctor`:**
  - Интегрирует полную проверку среды выполнения/инструментария (исправление проверки minor/patch semver Node в `apps/cli/src/doctor.ts:55-64`, `detectGoEnvironment` для Go и обновленный `detectPythonEnvironment` для Python) с новым отчетом о соответствии структуры (диагностика `project` / `stack`).
  - _Критерии приемки:_ `schema/doctor.schema.json` точно моделирует `python`, `stack` и диагностику соответствия проекта; `doctor --json` проходит валидацию по схеме во всех 3 экосистемах.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Пользовательский Zealakit Agent Skill (`skills/zealakit/SKILL.md` `[NEW]`):**
  - Переименовать существующий навык сопровождающего `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`, чтобы устранить неоднозначность имени/назначения.
  - Создать пользовательский навык `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, поставляемый внутри публикуемого npm-пакета `zealakit` (`"skills"` в `package.json:files`), документирующий цикл работы агента: Шаг 0 Предполетная проверка версии и обновление → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Условия остановки.
  - Предоставить `zealakit skill install [--dir <path>]` `[NEW]` (и опционально устанавливать в `.agents/skills/zealakit/` во время scaffold/check), чтобы проекты и среды агентов могли устанавливать/синхронизировать навык локально.
  - _Критерии приемки:_ Навык проходит проверки стиля/ссылок `repo-docs`; агент, работающий исключительно по инструкциям `SKILL.md`, завершает цикл `plan` → `create` → `add` → `check` с использованием допустимых флагов и имен инструментов MCP.

- **FR-12 (`P0`) — Защищенный MCP-сервер (`apps/mcp/src/server.ts`):**
  - Предоставляет 8 инструментов: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (`recommend` и `list_templates.discovery` удалены).
  - Применяет `resolveInsideRoot` ко **всем** инструментам, принимающим пути, включая `plan` (предотвращая зондирование существования `../../etc`), исправляет ошибку `rel.startsWith("..")` (`..foo`), удаляет необъявленные входные свойства в `validateInputSchema`, проверяет обертку JSON-RPC 2.0 и `id`, восстанавливается после отклоненных записей в `queue` запросов и обрабатывает ошибки `input`.
  - _Критерии приемки:_ `tests/unit/mcp.test.ts` проверяет все 8 инструментов, отклонение обхода каталогов в `plan`, принятие `..foo`, удаление лишних ключей и выполнение инструмента `check`.

- **FR-13 (`P1`) — Стандартизированная обертка CLI `--json`:**
  - Все команды, поддерживающие `--json` (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`), выводят валидный JSON в `stdout` как для успешных, так и для ошибочных состояний, без утечки обычного текста в `stderr` при передаче `--json`.
  - Обертка ошибок стандартизирована как `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (при этом `info --json` сохраняет `{ schemaVersion, command, filters, data }` при успехе и обертку ошибки при ошибках использования).
  - _Критерии приемки:_ Каждая ранняя ошибка использования/валидации в режиме `--json` во всех командах выдает в `stdout` корректный JSON, соответствующий схеме, и пустой `stderr`.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — Контроль доверия внешних recipe и защита архивов:**
  - В `create`, `add`, `outdated`, `doctor` и `check` разбирать внешние спецификации и проверять локальный кэш **до** выполнения любых сетевых запросов или распаковки `tar`; сначала требовать `--trust-external` (неинтерактивно) или интерактивное подтверждение (`initialValue: false` как в `create`, так и в `add`). Добавить `--trust-external` в `outdated` и `check`.
  - Отклонять `.` и `..` в `GITHUB_NAME`, выполнять потоковое чтение байтов архива с жестким прерыванием на `maxArchiveBytes` (предотвращая OOM при отсутствии `content-length`), отклонять специальные файлы tar (`p`, `b`, `c`, `s`) и имена файлов с переводами строк, передавать `--no-same-permissions --no-same-owner` в `tar -xzf`, исправить добавление конфликтующих recipe и перезапись дублирующихся ID в `apps/cli/src/external.ts`, распознавать пути Windows в `isExternalRecipeSpec` и добавить валидацию PEP 508 URL/VCS и директив `go.mod` для внешних recipe Python/Go в `packages/core/src/recipes/data.ts`.
  - _Критерии приемки:_ Тесты безопасности подтверждают ноль сетевых вызовов и ноль вызовов `tar`, когда внешнее подтверждение отклонено или отсутствует `--trust-external`.

- **FR-15 (`P0`) — Защита `install` в недоверенной конфигурации проекта:**
  - `defaults.install: true` / `defaults.git: true` в `./zealakit.config.json` (или `install: true` в пресете уровня проекта) никогда не запускают установку пакетов или `git init` в неинтерактивных запусках (включая `create app -w oxc` или `create app --preset p` без `-y`), если это явно не запрошено через CLI `--install`/`--git`.
  - _Критерии приемки:_ Тест подтверждает, что `zealakit create app -w oxc` в каталоге со вредоносным `./zealakit.config.json` (`{"defaults":{"install":true}}`) не запускает `npm/pnpm install`.

- **FR-16 (`P0`) — Изоляция реестра и адаптеров + безопасность символических ссылок:**
  - Перенести `adapters` (и `detectors`) из глобальной `Map` модуля в `packages/core/src/scaffold/manifest.ts` в `Registry`, изолированный через `AsyncLocalStorage` и очищаемый с помощью `clearRegistry()`; обновить JSDoc `ZealakitOptions.ecosystems` соответствующим образом.
  - Фильтровать `withDefaultRecipes(scope, recipeIds, ecosystem)` по `ecosystem`.
  - Проверять существование шаблона перед разрешением адаптеров в `plan.ts` и `validation/index.ts`; обрабатывать висячие символические ссылки в `commit.ts` и обычный файл `targetDir` в `target-dir.ts` (`ENOTDIR`); исправить сравнение `/var` → `/private/var` в macOS для `assertStagingRealPath`; проверять символические ссылки перед `mkdirSync` и перед перезаписью существующих файлов в общих `writeStagedFile`, `mergeGoSum`, `copyDocsChecker` и после каждого `copyRecipe`.
  - _Критерии приемки:_ Параллельные/последовательные экземпляры `createZealakit({ ecosystems: [goEcosystem] })` и `createZealakit({ ecosystems: [nodeEcosystem] })` никогда не разделяют адаптеры и не допускают утечки recipe по умолчанию между экосистемами.

- **FR-17 (`P0`/`P1`) — Паритет экосистем Python и Go:**
  - **Python (`P0`):** Исправить `packages/ecosystem-python/src/toml.ts`, чтобы встроенная закрывающая `]` никогда не удаляла последующие ключи `[project]`, комментарии `#` никогда не раскомментировались в активные зависимости, сохранялись `[project] # comment` и CRLF, работали строки в одинарных кавычках, а в `recipeRequirements` учитывались PEP 508 extras и нормализация регистра.
  - **Go (`P1`):** Реализовать `goManifestAdapter.planMerges()` поверх `recipe.manifest.goModules` с обнаружением конфликтов; проверять `goModules` и документацию агентов в `validateGoOutput`; исправить `GO_VERSION_RE` и `extractGoVersionLabel` для предварительных версий Go (`go1.24rc1`); исправить проверку точки в первом сегменте `modulePathForProject`; добавить поддержку `redis` в `docker-go.ts`; исправить `EINVAL` при запуске `.cmd`/`.bat` в Windows и зависания по таймауту каналов дочерних процессов через общий раннер `@zealakit/core/ecosystem`.
  - **Паритет (`P1`):** Синхронизировать `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` и `schema/create-result.schema.json` во всех 3 экосистемах; добавить покрытие Python в `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) и `publish.yml`.

- **FR-18 (`P1`) — Безопасность и надежность локального монитора зависимостей:**
  - Требовать `isAllowedMutationRequest` в `POST /api/refresh`; проверять имена npm-пакетов и ограничивать размер `registryCache` в `GET /api/versions`; вычислять `latestPatch`/`latestMinor` для каждой версии `declared` в манифесте вместо кэширования результата первого манифеста; создавать резервные копии и откатывать измененные `.ts`-файлы recipe при массовых обновлениях, не помечая их как `lockfileSynced: true`; добавить блокировку параллельных мутаций; возвращать HTTP `400`/`413` для некорректных входных данных; добавить таймауты и ограничения параллелизма для запросов к реестру; зафиксировать Pico CSS с помощью SRI + CSP; обновить устаревшие AI-подсказки `Biome` на `Oxlint + Oxfmt` и добавить `@zealakit/ecosystem-python`.
  - _Критерии приемки:_ Модульные/интеграционные тесты монитора проверяют отклонение CSRF на `/api/refresh`, откат `.ts`-файлов recipe при неудачном массовом обновлении и точные цели patch/minor для каждого манифеста.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check` и `materialize` выдают идентичный результат для идентичных входных данных и состояния диска. | Снэпшот- и контрактные тесты (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | Ноль сетевых вызовов или установок внешних подпроцессов во время `plan`, `check`, `info` или защищенных `create`/`add`/`outdated`/`doctor` без явных флагов согласия. | Тест в песочнице с заблокированной сетью + юнит-тесты trust-gate. |
| **NFR-03** | **Performance** | `zealakit check` выполняется за < 200 мс на типичном сгенерированном проекте (без временной промежуточной копии); `getInfo()` кэширует совместимость recipe один раз за вызов (устраняя 3× синхронных обходов ФС `O(T × R)`). | Бенчмарк / проверка времени в наборе юнит-тестов. |
| **NFR-04** | **Contract Stability** | Все снэпшоты CLI `--help`, JSON-схемы (`schema/*.schema.json`), коды выхода (`0/1/2/3`), `zealakit.json` v1/v2 и экспорты `@zealakit/core` + `zealakit/api` зафиксированы контрактными тестами. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | Полная поддержка macOS (включая realpath `/var` → `/private/var`), Linux и Windows (прокладки `.cmd`/`.bat`, `PATH` в кавычках, зарезервированные имена устройств `con`/`nul`/`com1`…, сохранение CRLF, внешние пути с обратной косой чертой, подсказки об ошибках символических ссылок в режиме разработчика). | Кроссплатформенные юнит-тесты путей и исполняемых файлов + матрица CI. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, только ESM, `oxlint --deny-warnings`, `oxfmt --check`, псевдонимы `type` (без `interface`). Публикуемый архив исправляет несоответствие корневого `types`, включает `skills/` + `schema/` и исключает раздутые `dist/*.map` (> 1.72 МБ). | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | Модульные тесты CLI запускаются с изолированными временными `HOME` и `XDG_CONFIG_HOME` и никогда не читают и не зависят от `~/.config/zealakit/config.json` разработчика. | Набор тестов проходит идентично с чистыми или пользовательскими `HOME` / `XDG_CONFIG_HOME`. |

---

## 6. Success Metrics & Release Readiness Criteria

Программа стратегического перепозиционирования и усиления безопасности готова к выпуску `1.0.0-beta.6` (и последующему повышению до `1.0.0` после внешней обкатки), когда пройдены **все** следующие проверки:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles` и `apps/cli/src/discovery` удалены; поиск по всему репозиторию подтверждает ноль ссылок в коде на `discovery` / `--discover` / `recommend` за пределами исторических записей в `CHANGELOG.md`.
2. **All P0 & P1 Fixes Verified:** Каждая проблема безопасности/потери данных P0 (S1–S8, Python TOML, `presets.ts` `EPERM`, изоляция адаптеров реестра, `package.json` `types`/версия, `.gitignore`) и ошибка P1 имеют отдельный регрессионный тест.
3. **Compliance Engine Green:** `zealakit check --json` и MCP `check` проходят валидацию по схеме (`schema/check.schema.json`) на фикстурах Node, Go, Python и рабочих пространств stack, включая полные циклы `--strict` и `--fix`.
4. **Agent Loop Verified:** Автоматизированный интеграционный тест симулирует рабочий процесс `skills/zealakit/SKILL.md` (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) через MCP и CLI `--json` с нулевым количеством ошибок или незащищенных записей.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` и `pnpm test:integration` завершаются с кодом `0` в `.github/workflows/ci.yml` и `.github/workflows/publish.yml`.
