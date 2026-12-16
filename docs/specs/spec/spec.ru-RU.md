# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**Статус документа:** Реализовано / Исторический (`1.0.0-beta.6` в ветке `feat/ai-agent-compliance-pivot`)  
**Сопутствующий BRD:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md)  
**Репозиторий:** `zealakit` (корневое рабочее пространство)  
**Базовый коммит:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Соглашения:** ESM-импорты `.js`, TypeScript `type`-алиасы (никогда `interface`), имена файлов в kebab-case, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Обозначения:** Все предлагаемые новые файлы, каталоги, команды, инструменты и схемы помечены `[NEW]`.

---

## 1. Target System Architecture

### 1.1 Module & Dependency Architecture

```mermaid
flowchart TD
    subgraph Surfaces
        CLI["apps/cli (CLI Binary)"]
        API["apps/api (zealakit/api)"]
        MCP["apps/mcp (Stdio JSON-RPC 2.0)"]
        MON["monitor/ (Local Dep Monitor)"]
    end

    subgraph ConsumerSkill["Consumer Skill [NEW]"]
        SKILL["skills/zealakit/SKILL.md + reference.md"]
    end

    subgraph Ecosystems["Ecosystem Plugins (via @zealakit/core/ecosystem)"]
        NODE["@zealakit/ecosystem-node"]
        GO["@zealakit/ecosystem-go"]
        PY["@zealakit/ecosystem-python"]
    end

    subgraph Core["@zealakit/core (Zero ecosystem imports, Zero discovery/)"]
        REG["Registry + AsyncLocalStorage (Templates, Recipes, ManifestAdapters, ToolchainDetectors)"]
        SCAF["scaffold/ (plan -> materialize -> validate -> commit)"]
        CHECK["project/check.ts [NEW] + add.ts + stack.ts"]
        INFO["info/ (Schema v5, cached compat)"]
        EXT["recipes/external.ts + data.ts"]
        ECO_SPI["ecosystem.ts (writeStagedFile, appendEnvSection, runProcess, resolveExecutable, ToolchainStatus)"]
    end

    CLI --> Core
    CLI --> MCP
    API --> Core
    API --> Ecosystems
    MCP --> API
    Ecosystems --> ECO_SPI
    SKILL -. guides agents .-> MCP
    SKILL -. guides agents .-> CLI
```

### 1.2 Boundary & Workspace Rules

1. **Нулевая связанность с `discovery/` или `profiles/`:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**` и `apps/cli/src/discovery/**` не существуют в целевой архитектуре.
2. **Нулевые прямые импорты CLI → Ecosystem:**
   - Удалить `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` из [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14); проверять имена проектов через `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)`, экспортируемый через `@zealakit/core/internal`.
   - Удалить прямые импорты `detectGoEnvironment` и `detectPythonEnvironment` из [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15); регистрировать `ToolchainDetector` для каждой экосистемы в `Registry` через `@zealakit/core/ecosystem` и вызывать `detectToolchain(ecosystem, options)` из core.
   - Удалить жестко заданный переключатель `node`/`go` в [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92); проверять `--ecosystem` по `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **Согласование Workspace и `tsconfig.json`:**
   - Добавить `"apps/mcp"`, `"tests"`, `"scripts"` и `"monitor"` в `references` корневого [tsconfig.json](../../../tsconfig.json) или явно задокументировать, почему `pnpm-workspace.yaml` охватывает только `packages/*` и `apps/*` (добавить минимальный приватный `"package.json"` или ограничить `pnpm-workspace.yaml` каталогами `packages/*` и `apps/cli`, чтобы `apps/api` и `apps/mcp` не подпадали под `apps/*` без манифестов).
   - Удалить вводящее в заблуждение корневое поле `"types"` из [package.json](../../../package.json#L118) (оставить `"types"` строго внутри `exports["./api"]`, так как `"."` запускает CLI-бинарник).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Область | Точные пути | Кол-во |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` и `constants/index.ts`:**
   - Удалить `DEFAULT_UI_FRAMEWORK_PREFERENCE` и `DefaultUiFrameworkPreference` из `ui-frameworks.ts`; сохранить `UI_FRAMEWORKS` и `UiFramework`.
   - Оставить только `ecosystems.js`, `recipe-categories.js`, `scopes.js` и `ui-frameworks.js` в `constants/index.ts`.
2. **`packages/core/src/types.ts`:**
   - Удалить импорт `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable` и `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts`, `packages/core/src/index.ts` и `apps/api/src/index.ts`:**
   - Удалить `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()` и все экспорты `./discovery/api/index.js` + `DiscoveryAnswers`.
   - Сохранить `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts`:**
   - Удалить константы Discovery (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), экспорты `./discovery/api/index.js`, `./discovery/index.js`, `./profiles/index.js`, а также `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - Увеличить `INFO_SCHEMA_VERSION = 5 as const`.
   - Удалить `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}` и соответствующие функции фильтрации/запросов.
6. **Реестры экосистем (46 файлов):**
   - Удалить свойства `discovery: { ... }` / `discoverable: false` из:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 шаблонов) + 28 файлов рецептов в `packages/ecosystem-node/src/registry/recipes/*.ts` (сохранить `hint` в `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts` и `writeDocsProfile` в `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 шаблона) + 9 файлов рецептов в `packages/ecosystem-go/src/registry/recipes/*.ts` (сохранить `writeDocsProfile` в `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` в `fastapi-api` и `python-worker`) + 6 файлов рецептов в `packages/ecosystem-python/src/registry/recipes/*.ts` (сохранить `writeDocsProfile` в `docs-python.ts`).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: удалить стартовый блок `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability` и обновить описания root/create/info.
   - `create.ts`: удалить `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession` и `session.feedback`. Сохранить явный отказ при передаче `--discover` или задокументировать удаление в `CHANGELOG.md`.
   - `prompts.ts`: удалить `promptCreationMode()` и `runDiscoveryPrompts`; `runInteractivePrompts()` возвращает `Promise<ScaffoldConfig | null>` напрямую из ручного выбора шаблона/рецепта.
   - `options.ts`, `stack.ts`, `info.ts`: удалить опции `discover`, `projectType`, `capability` и ветки форматирования.
8. **MCP, скрипты, тесты и документация:**
   - `apps/mcp/src/server.ts`: удалить `ZealakitApiError`, `list_templates.inputSchema.properties.discovery` и инструмент `recommend` (заменен на `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: заменить 2 smoke-кейса `create --discover --json` (L211–260) на smoke-кейсы `create --dry-run --json`, `create --json` и `check --json`.
   - `schema/info.schema.json`: удалить `projectTypes` и `capabilities`.
   - Отредактировать 15 частично затрагивающих discovery тестовых файлов (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) и перегенерировать `tests/fixtures/help/{root,create,info}.txt`.
   - Обновить `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` и добавить раздел `## Breaking` в `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` и `scripts/sync-shared-skills.ts`
- Вызовы `writeDocsProfile` в `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (сканер зависимостей `discoverManifests`)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `hint: "Recommended"` в рецептах `oxc.ts`, `hookform-zod.ts` и `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) и стековый `zealakit.json` (`schemaVersion: 2`) остаются неизменными и на 100% читаемыми; существующие проекты `v1.0.0-beta.4` / `v1.0.0-beta.5` продолжают работать с `add`, `check`, `doctor` и `outdated`.
- `INFO_SCHEMA_VERSION` корректно увеличивается с `4` до `5`; `CHANGELOG.md` и `docs/stability.md` фиксируют критическое удаление `discovery`, `--discover`, `recommend`, `ZealakitApiError` и полей discovery в `info` v4.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

Создать `packages/core/src/project/check.ts` `[NEW]` (сохранив `packages/core/src/project/checks.ts` как тонкий реэкспорт совместимости или аккуратно перенеся вызывающий код). По умолчанию он работает **только для чтения и офлайн** — без staging во временные каталоги, без сетевых запросов, без установок через пакетный менеджер — если явно не указаны `--fix` или `--trust-external`.

```typescript
// packages/core/src/project/check.ts [NEW]
export type DiagnosticSeverity = "error" | "warn" | "info";

export type CheckCategory =
  | "manifest"
  | "layout"
  | "agent-skills"
  | "dependencies"
  | "env"
  | "toolchain";

export type StructureDiagnostic = {
  code: string;
  category: CheckCategory;
  severity: DiagnosticSeverity;
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type CheckSummary = {
  errors: number;
  warnings: number;
  info: number;
  autoFixable: number;
};

export type AppliedStructureFix = {
  code: string;
  path?: string;
  action: string;
};

export type ProjectCheckReport = {
  schemaVersion: 1;
  ok: boolean;
  dir: string;
  isZealakitProject: boolean;
  strict: boolean;
  manifest?: {
    template: string;
    ecosystem: EcosystemId;
    kitVersion: string;
    recipes: string[];
  };
  summary: CheckSummary;
  diagnostics: StructureDiagnostic[];
  appliedFixes?: AppliedStructureFix[];
};

export type CheckProjectOptions = {
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  installCommand?: string;
};
```

Опциональные декларативные правила в `TemplateConfig` и `RecipeConfig` в `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

Если они опущены, правила выводятся автоматически из каталога шаблона, `shared/` + `overlays/<overlayId>/` рецепта, `scaffold/agent-entry.md`, `.agents/skills/*`, зависимостей/скриптов манифеста и `.env.example`.

### 3.2 Deterministic Rule Catalog

| Код | Категория | Уровень по умолч. | Логика проверки | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | Отсутствуют как `zealakit.json` (v1), так и стек v2; возвращает `isZealakitProject: false`. | `false` | Инициализируйте или восстановите `zealakit.json` по `schema/zealakit.schema.json`. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` не проходит проверку JSON или схемы. | `false` | Исправьте некорректные поля, указанные в `zealakit.json`. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` отсутствует в активном реестре. | `false` | Обновите `zealakit` или проверьте `template` id в `zealakit.json`. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | Идентификатор рецепта в `manifest.recipes` не зарегистрирован (встроенный или загруженный внешний). | `false` | Передайте `--trust-external` для внешнего рецепта или обновите `zealakit`. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | Обновите установленный `zealakit` до `>= <kitVersion>`. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | Запись `github:` в `externalRecipes` не содержит `sha`. | `false` | Повторно примените или зафиксируйте коммит `sha` в `zealakit.json`. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | Наличие утекших `overlays/`, `shared/`, `scaffold/` или лишнего `pnpm-workspace.yaml`. | `false` | Удалите утекший путь метаданных комплекта `<path>`. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` и существует верхнеуровневый `src/` (например, `nuxt`). | `false` | Переместите файлы из `src/` в `<srcDir>/` и удалите `src/`. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | Любая символическая ссылка внутри проекта разрешается за пределы `fs.realpathSync(root)`. | `false` | Замените выходящую за пределы ссылку `<path>` на цель внутри корня или реальный файл. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | Отсутствует ожидаемый файл рецепта (нормализует как корневой, так и вложенный `_gitignore` → `.gitignore`). | `false` | Восстановите `<path>` через `zealakit add <recipe> --overwrite-files` или вручную. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | Нарушены `structure.requiredFiles`, `requiredDirs` или `forbiddenPaths` шаблона/рецепта. | `false` | Создайте/удалите `<path>` согласно контракту структуры шаблона/рецепта. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | Существует `.cursor` без `.agents`, или `.agents` не является реальным каталогом внутри корня. | `false` | Создайте каталог `.agents/` и пересоздайте ссылку `.cursor -> .agents`. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` отсутствует, не является ссылкой, цель `!== ".agents"` или разрешается вне `realRoot`. | `true` | Запустите `zealakit check --fix` или `ln -sfn .agents .cursor`. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | Отсутствует `AGENTS.md` или `CLAUDE.md`, когда шаблон/рецепты ожидают документацию агента. | `false` | Восстановите `AGENTS.md` / `CLAUDE.md` из шаблона. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | Непустые строки `<recipe>/scaffold/agent-entry.md` отсутствуют в `AGENTS.md` / `CLAUDE.md`. | `true` | Запустите `zealakit check --fix` для вставки отсутствующей записи в `<doc>`. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | Файл `.agents/skills/<name>/SKILL.md` шаблона/рецепта отсутствует в `.agents/skills/` проекта. | `true` | Запустите `zealakit check --fix` для восстановления навыка `<name>`. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | Применен `docs`/`docs-go`/`docs-python`, но `.agents/skills/repo-docs/profile.json` или `scripts/check-docs.mjs` отсутствует/невалиден. | `true` | Запустите `zealakit check --fix` для восстановления `scripts/check-docs.mjs` / `profile.json`. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | Отсутствует манифест экосистемы (`package.json`, `go.mod` или `pyproject.toml`). | `false` | Восстановите отсутствующий манифест `<path>`. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Объявленная зависимость из примененного рецепта отсутствует в `package.json` / `go.mod` / `pyproject.toml`. | `false` | Добавьте `<pkg>` (`<range>`) в `<manifestPath>` или запустите `zealakit add`. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Скрипт, объявленный примененным рецептом, отсутствует в `package.json`. | `false` | Добавьте скрипт `<name>` в `package.json`. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | Отсутствует `node_modules` / `go.sum` / `.venv` (через `adapter.dependencyStatus`). | `false` | Выполните `<pm> install` / `go mod tidy` / `uv sync`. |
| `ENV_FILE_MISSING` | `env` | `warn` | Существует `.env.example`, но отсутствует `.env`. | `false` | Выполните `cp .env.example .env` и заполните секреты. |
| `ENV_KEY_MISSING` | `env` | `warn` | Ключ, объявленный в `.env.example` (или `structure.requiredEnvKeys`), отсутствует в `.env` (или `.env.example`). | `false` | Добавьте `<KEY>=` в `.env` (никогда не коммитьте реальные секреты). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **только** выполняет исправления, где `autoFixable === true`:

1. `AGENT_CURSOR_SYMLINK_INVALID`: Вызывает `ensureCursorAgentsSymlink(root)` (сначала проверяет, что `.agents` является реальным каталогом внутри корня; при `EPERM`/`EACCES` выводит подсказку о режиме разработчика Windows).
2. `AGENT_ENTRY_MISSING`: Вызывает `insertAgentEntry()` (используя callback replacer + нормализацию CRLF) для добавления отсутствующих строк `scaffold/agent-entry.md` в существующие `AGENTS.md` / `CLAUDE.md`.
3. `AGENT_SKILL_MISSING`: Копирует отсутствующие каталоги `.agents/skills/<name>/` из исходников шаблонов/рецептов комплекта с проверками безопасности `assertStagingRealPath` перед записью.
4. `AGENT_DOCS_PROFILE_INVALID`: Копирует отсутствующий `scripts/check-docs.mjs` через `copyDocsChecker(root)` (никогда не перезаписывает настроенный пользователем `profile.json`).

**Защитный барьер:** Если цель находится в грязном рабочем дереве git (`git status --porcelain` не пуст), `--fix` отказывается вносить изменения, если не передан флаг `--force`. После применения исправлений `checkProject` запускается повторно, чтобы `summary` и `ok` отражали состояние после исправления.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Команда (`apps/cli/src/check.ts` `[NEW]`):** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Поддерживает одиночные проекты (`zealakit.json` v1) и стековые рабочие пространства (`zealakit.json` v2): проверяет все элементы в `stack` (возвращая `stack: Record<string, ProjectCheckReport>`) или фильтрует по `--app <name>`.
  - **Коды возврата:** `0`, если `ok === true` (если `isZealakitProject === false`, `check` выдает `MANIFEST_MISSING` с `severity: "error"`, поэтому `ok === false` и код возврата `3`); `3`, когда `summary.errors > 0` или (`strict && summary.warnings > 0`); `2` при неверных флагах/неизвестном `--app`; `1` при внутренних ошибках.
- **Связь с `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` проверяет **локальные инструментарии среды выполнения** (`node`, `go`, `python`) **плюс** вызывает обновленный `checkProject` / проверку стека внутри проекта Zealakit (вне проекта Zealakit `doctor` НЕ падает с ошибкой `MANIFEST_MISSING`, сохраняя использование `doctor` для проверки свежих рабочих станций).
  - Исправить сравнение версий Node в `doctor.ts:55-64` для разбора полных `major.minor.patch` относительно `engines.node` (`>=22.12.0`).
  - Обновить `schema/doctor.schema.json`, включив `python`, `stack` и опциональное поле `diagnostics: StructureDiagnostic[]` внутри `project`.

### 3.5 JSON Schema: `schema/check.schema.json` `[NEW]`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "zealakit check --json",
  "oneOf": [
    {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "schemaVersion",
        "ok",
        "dir",
        "isZealakitProject",
        "strict",
        "summary",
        "diagnostics"
      ],
      "properties": {
        "schemaVersion": { "const": 1 },
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "strict": { "type": "boolean" },
        "manifest": {
          "type": "object",
          "required": ["template", "ecosystem", "kitVersion", "recipes"],
          "properties": {
            "template": { "type": "string" },
            "ecosystem": { "type": "string", "enum": ["node", "go", "python"] },
            "kitVersion": { "type": "string" },
            "recipes": { "type": "array", "items": { "type": "string" } }
          }
        },
        "summary": {
          "type": "object",
          "required": ["errors", "warnings", "info", "autoFixable"],
          "properties": {
            "errors": { "type": "integer", "minimum": 0 },
            "warnings": { "type": "integer", "minimum": 0 },
            "info": { "type": "integer", "minimum": 0 },
            "autoFixable": { "type": "integer", "minimum": 0 }
          }
        },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        },
        "stack": {
          "type": "object",
          "additionalProperties": { "$ref": "#/definitions/memberReport" }
        },
        "appliedFixes": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["code", "action"],
            "properties": {
              "code": { "type": "string" },
              "path": { "type": "string" },
              "action": { "type": "string" }
            }
          }
        }
      }
    },
    {
      "type": "object",
      "additionalProperties": false,
      "required": ["ok", "error"],
      "properties": {
        "ok": { "const": false },
        "error": {
          "type": "object",
          "required": ["code", "messages"],
          "properties": {
            "code": { "type": "string", "enum": ["usage", "validation", "internal"] },
            "messages": { "type": "array", "items": { "type": "string" } }
          }
        }
      }
    }
  ],
  "definitions": {
    "diagnostic": {
      "type": "object",
      "required": ["code", "category", "severity", "rule", "message", "autoFixable"],
      "properties": {
        "code": { "type": "string" },
        "category": {
          "type": "string",
          "enum": ["manifest", "layout", "agent-skills", "dependencies", "env", "toolchain"]
        },
        "severity": { "type": "string", "enum": ["error", "warn", "info"] },
        "rule": { "type": "string" },
        "path": { "type": "string" },
        "message": { "type": "string" },
        "fixHint": { "type": "string" },
        "autoFixable": { "type": "boolean" }
      }
    },
    "memberReport": {
      "type": "object",
      "required": ["ok", "dir", "isZealakitProject", "summary", "diagnostics"],
      "properties": {
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "summary": { "type": "object" },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        }
      }
    }
  }
}
```

---

## 4. Consumer Agent Skill (`SKILL.md`), MCP Server & CLI `--json` Spec

### 4.1 Resolving the Skill Naming Collision

В настоящее время `.agents/skills/zealakit/SKILL.md` документирует **поддержку самого репозитория Zealakit**. Чтобы поставлять чистый пользовательский навык без коллизий:

1. Переименовать `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` и обновить ссылки в [AGENTS.md](../../../AGENTS.md#L8-L9) и `.agents/rules/zealakit.mdc`.
2. Создать пользовательский навык в `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`:
   - Добавить `"skills"` в `"files"` корневого [package.json](../../../package.json#L10-L33).
   - Установить `"userSkills": "skills"` в [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15).
   - Добавить `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`), который копирует `skills/zealakit/` в `<dir>/.agents/skills/zealakit/` и безопасно обеспечивает символическую ссылку `.cursor -> .agents`.

### 4.2 `skills/zealakit/SKILL.md` `[NEW]` Operating Loop

```markdown
---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python projects with Zealakit using deterministic dry-run planning, gated execution, and structure compliance checks. Use when creating a project, adding recipes, or fixing zealakit.json / agent-skill / layout drift via MCP or CLI `--json`.
---

# Zealakit Agent Workflow

Follow this exact loop. Never guess template/recipe IDs or write without a plan.

## 0. Mandatory Pre-Flight Version Check & Upgrade

Before invoking any `zealakit` command (`create`, `add`, `check`, `doctor`, `outdated`, `info`), verify once per session that the installed `zealakit` CLI is up to date:

1. **Check Installed vs. Latest Version**:
   - Check the installed version with `zealakit --version` (or `./node_modules/.bin/zealakit --version` if installed locally; for ephemeral `npx` / `pnpm dlx` usage, prefer invoking `zealakit@<tag>` directly).
   - Compare against the npm registry using the project's package manager or global install tool: run `npm view zealakit dist-tags --json` (or `pnpm view zealakit dist-tags --json`) and match the release channel to the installed version (`beta` for `-beta.*`, `next` for other prereleases, or `latest` for stable—upgrading to `latest` if a stable release supersedes an installed prerelease within the same major). Fall back to `npm view zealakit version` / `pnpm view zealakit version` when querying `latest`.
   - If the registry check fails or times out (offline environment), log a brief warning and proceed with the currently installed version.
2. **Upgrade Policy**:
   - **Up to date**: Proceed immediately to Step 1.
   - **Newer patch / minor / pre-release within the same major** (e.g., `1.0.0-beta.5` -> `1.0.0-beta.6`, `1.0.0-beta.6` -> `1.0.0`, or `1.0.0` -> `1.1.0`): Upgrade automatically using the matching install method (`pnpm add -g zealakit@<tag>`, `npm i -g zealakit@<tag>`, updating local `devDependencies`, or running `npx -y zealakit@<tag>` / `pnpm dlx zealakit@<tag>` when invoked ephemerally), then verify with `zealakit --version`.
   - **Post-upgrade skill refresh**: After upgrading `zealakit`, if `.agents/skills/zealakit/` is already installed in the target workspace, refresh it via `zealakit skill install --force`.
   - **Newer major version** (e.g., `1.x` -> `2.x`): Do NOT upgrade blindly—inform the user of the major version jump and potential breaking changes, and ask for confirmation before upgrading.
3. **Once per Session**: Run this check once at the start of a task/session rather than repeating it on every subsequent `zealakit` call in the same turn. (If using `zealakit mcp` and upgrading mid-session, note that the host must restart the MCP server to pick up the new version.)

## 1. Inspect

- Existing project: read `zealakit.json` first; inspect drift with MCP `check` / `outdated` or `zealakit check --json`.
- New project: call MCP `list_templates` and `list_recipes` (or `zealakit info --json`) to discover valid IDs, `supportedScopes`, `uiFrameworks`, `conflicts`, and `dependsOn`.

## 2. Plan (Mandatory Dry-Run)

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`.
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.

## 4. Verify

- Run MCP `check` (`strict: true` in CI) or `zealakit check --json` after every `create` or `add`.

## 5. Targeted Remediation

- If `summary.autoFixable > 0`, run `zealakit check --fix --json` (or MCP `check` with `fix: true`).
- For non-autoFixable diagnostics, apply the targeted edit from `fixHint` at `path`, then re-run `check --json`.

## 6. Stop Conditions

Stop immediately and report to the user when:

- A newer **major** version of `zealakit` is available and requires user confirmation before upgrading.
- Any `blockers` remain unresolved.
- Two remediation iterations fail to clear `summary.errors`.
- `zealakit add` reports a dirty git tree or user-edited `conflict` files.
- An external recipe requires uncached network trust (`--trust-external`).
```

### 4.3 Hardened MCP Server (`apps/mcp/src/server.ts`)

| Инструмент | Запись | Ключевые аргументы | Поведение и усиление безопасности |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | Параметр `discovery` удален; неизвестные ключи отбрасываются. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | Неизвестные ключи отбрасываются перед вызовом `getRecipes`. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **Теперь вызывает `resolveInsideRoot(root, config.projectName)`** перед `zealakit.scaffold.plan`, чтобы `../../etc` не мог проверить `destinationExists`. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | Требует `confirm === true` и `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | По умолчанию `dryRun: true`; ограничено через `resolveInsideRoot`. |
| `check` `[NEW]` | `true` (при `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | По умолчанию `strict: false, fix: false`; ограничено через `resolveInsideRoot`; запускает `zealakit.project.check`. |
| `doctor` | `false` | `projectDir?` | Ограничено через `resolveInsideRoot`. |
| `outdated` | `false` | `projectDir?` | Ограничено через `resolveInsideRoot`. |

Дополнительные исправления MCP-сервера в [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts):

1. Исправить проверку префикса `resolveInsideRoot` (`L70`, `L79`): заменить `rel.startsWith("..")` на `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(чтобы`..foo` проходило).
2. Обрабатывать отсутствующий каталог `root` в `resolveInsideRoot` (`L75-77`) через `ToolError` вместо сырого `ENOENT`.
3. Отбрасывать неизвестные свойства в `validateInputSchema` (`L270-301`), возвращая новый объект, содержащий только ключи `schema.properties`, устраняя приведения `args as never` (`L111`, `L126`).
4. Проверять `message.jsonrpc === "2.0"` и тип `id` (`string | number | null`) в `handleMessage` (`L327-337`).
5. Перехватывать отклонения внутри цепочки промисов `queue` (`L404-414`) и подключать `options.input.on("error", ...)`, чтобы одна ошибка `EPIPE` не блокировала поток навсегда.
6. Поддерживать инкрементный счетчик `bufferBytes` вместо вызова `Buffer.byteLength(buffer, "utf8")` на каждом чанке (`L423`, `L440`).
7. Исключить сырой путь файловой системы хоста `root` из `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

Создать `apps/cli/src/json-output.ts` `[NEW]`:

```typescript
// apps/cli/src/json-output.ts [NEW]
export type JsonErrorCode = "usage" | "validation" | "internal";

export type JsonErrorEnvelope = {
  ok: false;
  error: {
    code: JsonErrorCode;
    messages: string[];
  };
};

export function emitJson(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

export function emitJsonError(code: JsonErrorCode, messages: string[]): void {
  emitJson({ ok: false, error: { code, messages } } satisfies JsonErrorEnvelope);
}
```

Правила, применяемые к `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate` и `preset list`:

- При передаче `--json` **ни один** обычный текстовый вывод ошибок или предупреждений не попадает в `stderr`; все сбои вызывают `emitJsonError(code, messages)` в `stdout` с соответствующим `ExitCode` (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- Исправить [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493): проверять конфликты `--stack` _до_ `applyPreset`, передавать разрешенные `options` (включая `pm`, `install`, `git` и `yes: json ? true : options.yes`) в `runStackCreate`, и исправить [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111), чтобы `ExitCode.INTERNAL` выдавал `"internal"` вместо `"validation"`.
- Выровнять конверты ошибок `recipe validate --json` и `preset list --json` к `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Адаптеры и детекторы инструментов для каждого реестра (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - Перенести `adapters: Map<EcosystemId, ManifestAdapter>` и `detectors: Map<EcosystemId, ToolchainDetector>` в `Registry`.
   - `clearRegistry()` очищает `templateMap`, `recipeMap`, `adapterMap` и `detectorMap`.
   - Обновить JSDoc `ZealakitOptions.ecosystems` в [client.ts](../../../packages/core/src/client.ts#L41-L45) для документирования изоляции на уровне экземпляра через `AsyncLocalStorage`.
2. **Значения по умолчанию в области видимости экосистемы (`packages/core/src/registry/catalog.ts:112-118`):**
   - Изменить сигнатуру на `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` и фильтровать `recipe.ecosystem === ecosystem`, когда указан `ecosystem` (или выводить из `template.ecosystem` в `plan.ts:88`).
3. **Защита от неизвестного шаблона и согласованность возвращаемых значений:**
   - В [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) и [validation/index.ts](../../../packages/core/src/validation/index.ts#L44) возвращать ошибку валидации досрочно, если `getTemplate(config.templateId)` равен `undefined`, до вызова `getManifestAdapterForConfig` или `validateProjectName`.
   - В [client.ts](../../../packages/core/src/client.ts#L226) возвращать `recipeIds: [...plan.config.recipeIds]` (в соответствии с `DiscoveryApi` и отражая разрешенные значения по умолчанию/зависимости).
   - Удалить неиспользуемый `ScaffoldConfig.targetDir` (`types.ts:175`) и неиспользуемую Map `requiredBy` (`resolve-recipes.ts:41,59-61`).
   - Лениво разрешать `getPackageRoot()` и `getKitVersion()` в `packages/core/src/scaffold/paths.ts` с `try/catch` вокруг `JSON.parse`, чтобы поврежденные родительские файлы `package.json` никогда не вызывали сбой при импорте модуля.
4. **Преобразования, документация агента, коммит и безопасность файлов:**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)): выводить `"null"` для элементов массива со значением `undefined`, опускать поля объекта со значением `undefined` и проверять, что корень является простым объектом в `transform.json`. Поддерживать `\r?\n` в `transformSource` и отклонять пустой `marker: ""`.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): использовать callback-заменители `(_, m) => \`\${m}\${block}\``(предотвращая порчу`$&`/`$1`) и сопоставители заголовков `\r?\n`, чтобы файлы CRLF никогда не теряли записи молча.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) и `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)): проверять через `lstatSync` с перехватом `ENOENT` / `ENOTDIR` вместо `existsSync` (корректная обработка висячих символических ссылок и обычных файлов).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) и [add.ts](../../../packages/core/src/project/add.ts#L393): сравнивать `fs.realpathSync(root)` вместо лексического `root` (исправляет `/var` → `/private/var` в macOS).
   - Объединить правила `_gitignore` (корневого и вложенного) и `vendor` / `TEMPLATE_SKIP_NAMES` в одном общем хелпере, используемом `inventory.ts`, `copy.ts` и `check.ts`.
   - В `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)) вызывать `assertStagingSymlinksSafe(targetDir)` после **каждого** `copyRecipe`; проверять `assertStagingRealPath` для назначения в `copyDocsChecker`.
   - Обернуть откат `applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) и очистку `stack.ts:299` в `try/catch`; усилить `readStackManifest` (`stack.ts:322-339`) для не-массивов/примитивов; заменить поиск по квадратным скобкам на обычных объектах на `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - Кэшировать `checkRecipeCompatibility` на время вызова `getInfo()` (`info/queries.ts`) и переиспользовать `buildScaffoldPlan` один раз в `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Экспортировать эти общие примитивы из [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) и удалить 3×/6× дубликаты в `ecosystem-node`, `ecosystem-go` и `ecosystem-python`:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - Вызывает `resolveStagingPath(targetDir, relativePath)`, проверяет `assertStagingRealPath` на самом глубоком существующем предке **до** `fs.mkdirSync(dir, { recursive: true })`, проверяет `assertStagingRealPath(targetDir, dir)` и проверяет `lstatSync(file)` (если существует, не должен быть символической ссылкой и `assertStagingRealPath(targetDir, file)` должен пройти) **до** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - Единая реализация, заменяющая `appendEnvExample` (`ecosystem-node`) и обе копии `appendEnvSection` (`ecosystem-go`, `ecosystem-python`), использующая безопасность `writeStagedFile`.
3. **`runProcess` и `resolveExecutable(name)` и `ToolchainStatus`:**
   - Перенести `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (удаляя кавычки PATH в Windows, отдавая приоритет `.cmd`/`.exe`/`.bat` через `PATHEXT` перед POSIX-скриптами без расширения) и `defaultRunCommand` → `runProcess` (безопасная обработка `.cmd`/`.bat` в Windows, ограничение буферов stdout/stderr и немедленное разрешение при таймауте, даже если дочерние процессы удерживают каналы открытыми).
   - Экспортировать `registerToolchainDetector(ecosystem, detector)`, чтобы `doctor` опрашивал зарегистрированные детекторы без прямого импорта пакетов экосистем.
   - Внедрить проверку белого списка во время выполнения для `PackageManager` (`npm | pnpm | yarn | bun`) внутри `ecosystem-node/src/manifest/adapter.ts` перед запуском процесса.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - Заменить хрупкое построчное сканирование в `packages/ecosystem-python/src/toml.ts` на настоящий TOML-парсер (`smol-toml` или `@iarna/toml` в зависимостях рабочего пространства core/python) для точного чтения + точечный обновитель массивов с сохранением комментариев (удаляет `#`-комментарии перед извлечением строк, обрабатывает закрывающую `]` на строке последнего элемента, поддерживает `[project] # comment` и одинарные кавычки, сохраняет CRLF).
  - Исправить `recipeRequirements` в `packages/ecosystem-python/src/manifest/adapter.ts:58-72` для нормализации имен PEP 508 + отсортированных extras (`psycopg[binary]` против `psycopg[pool]`, без учета регистра) для обнаружения конфликтов и дедупликации.
  - Обновить `packages/ecosystem-python/src/detect.ts` до асинхронного DI `ToolchainDetector`, возвращающего `ToolchainStatus` + `issues[]` с таймаутом и поддержкой shim в Windows.
  - Отклонять зарезервированные имена пакетов Python и зарезервированные имена устройств Windows (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) в `validateProjectName` всех 3 экосистем.
- **Go (`packages/ecosystem-go/`):**
  - Реализовать `goManifestAdapter.planMerges(config)`, читающий `recipe.manifest.goModules` с обнаружением конфликтов между рецептами.
  - Обновить `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) для проверки обязательных `goModules` в `go.mod` и документации агента (`AGENTS.md` / `CLAUDE.md`).
  - Исправить `version.ts:7-31`: привязать `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) и разрешить пререлизы в `extractGoVersionLabel` (`go1.24rc1`).
  - Исправить `modulePathForProject` (`manifest/adapter.ts:24-26`) для проверки `.` в **первом** сегменте пути (`firstSegment.includes(".")`), а не в любом месте `projectName`.
  - Исправить `mergeGoSum` (`registry/recipes/shared.ts:45-48`) для вызова `assertStagingRealPath` _до_ `fs.readFileSync`.
  - Добавить сервис `redis` и поддержку `REDIS_URL` в `docker-go.ts`.
- **Node (`packages/ecosystem-node/`):**
  - Обернуть чтение/парсинг/запись `package.json` в `postGenerate` в `try/catch` (возвращая `{ status: "failed", message }` согласно контракту `ManifestAdapter`) и привязать регулярное выражение semver (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - Добавить перекрестную проверку конфликтов между `dependencies` и `devDependencies` в `planPackageMerges` (`package-plan.ts:34-75`).
  - Проверять результаты `JSON.parse` с помощью `isJsonObject` в `oxc.ts`, `biome.ts` и `define.ts`, и использовать callback-заменители в преобразованиях `define.ts`.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **Шлюз доверия к внешним рецептам (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - Разделить парсинг (`parseExternalSpec` + проверка попадания в кэш) и сетевую загрузку/распаковку tar (`resolveExternalRecipe`).
   - Только при наличии некэшированных спецификаций `github:`: требовать `--trust-external` в неинтерактивных запусках/`--json`, либо запрашивать интерактивно с `initialValue: false` как в `create.ts`, так и в `add.ts` **до** вызова `fetch` или `tar`.
   - Добавить флаг `--trust-external` в `zealakit outdated` и `zealakit check` (никогда не загружать некэшированные спецификации `github:` неявно).
   - В `external.ts`: отклонять `.` и `..` в `GITHUB_NAME`; считывать `response.body` потоково с жестким счетчиком байтов, прерывающим загрузку на `maxArchiveBytes` (защита от chunked OOM DoS); отклонять tar-записи типа `p`, `b`, `c`, `s` и переводы строк в `tar -tzf`; передавать `--no-same-permissions --no-same-owner` в `tar -xzf`; распознавать пути Windows в `isExternalRecipeSpec`.
   - В `apps/cli/src/external.ts`: не добавлять конфликтующие рецепты в возвращаемый список (`L53`) и отклонять дублирующиеся ID внешних рецептов.
   - В `packages/core/src/recipes/data.ts`: добавить блокировку PEP 508 URL/VCS/`file://` для внешних Python-рецептов и блокировку инъекций директив/replace в `go.mod` для внешних Go-рецептов.
2. **Защита `install` в конфигурации проекта и исправления пресетов (`apps/cli/src/presets.ts`, `create.ts`):**
   - Игнорировать `install: true` и `git: true` из локального `./zealakit.config.json` проекта (`defaults` или проектные пресеты) при неинтерактивном выполнении, если `--install` / `--git` не переданы явно в CLI.
   - В `readConfigFile` (`presets.ts:51-58`) разделять ошибки `fs.readFileSync` (`EPERM`/`EACCES`) от ошибок `JSON.parse` и отклонять JSON-корни, не являющиеся простыми объектами.
   - Поддерживать `defaults.packageManager` наряду с `defaults.pm`; удалять устаревший `presets.json` в `removePreset` только _после_ успешного `writeUserPresets`.
3. **Сервер и UI монитора (`monitor/server.ts`, `monitor/index.html`):**
   - Требовать `isAllowedMutationRequest(req)` на `POST /api/refresh` (защита от CSRF) и ужесточить проверку `content-type` (`=== "application/json"` или `application/json; charset=utf-8`).
   - Проверять имена пакетов на `GET /api/versions?name=` (регулярное выражение имен npm, отклонение `..` / обхода путей) и ограничить размер `registryCache` (LRU / макс. 500 записей).
   - Вычислять `latestPatch` / `latestMinor` для каждого ключа `(package, declaredVersion)` вместо кэширования базовой линии первого манифеста для всех манифестов.
   - Создавать резервные копии и откатывать `.ts`-файлы рецептов при сбое массовых обновлений, не устанавливать `lockfileSynced: true` для правок `.ts`-файлов рецептов, добавить мьютекс мутаций в памяти и возвращать HTTP `400` / `413` для ошибок валидации/размера тела вместо `500`.
   - Добавить `AbortSignal.timeout(10_000)` + лимит параллелизма (8) к запросам npm; добавить SRI `integrity` + `Content-Security-Policy` для Pico CSS; исправить ссылки `npmjs.com` для scoped-пакетов (`@scope/pkg`); обновить устаревшие AI-промпты `Biome` на `Oxlint + Oxfmt` + пакеты экосистемы Python.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Элемент | Файл | Точное исправление |
| :-- | :-- | :-- |
| Согласование версий | `package.json:3`, `CHANGELOG.md` | Поднять `version` до `1.0.0-beta.6`, добавить заметки о релизах `1.0.0-beta.5` / `1.0.0-beta.6`, заменить устаревший `pnpm fmt` на `pnpm format`. |
| Ошибка `types` в корне | `package.json:118` | Удалить верхнеуровневый `"types": "./dist/types/apps/api/src/index.d.ts"` (`types` остается внутри `exports["./api"].types`). |
| Раздувание tarball | `package.json:10-33`, `.npmignore` | Добавить `"skills"` и `"!dist/**/*.map"` в `files` (экономия ~1.72 МБ); синхронизировать исключения `.npmignore` с `package.json`. |
| Dotfiles `.gitignore` | `.gitignore:18` | Изменить `/templates/*/_gitignore` → `/templates/**/_gitignore`, чтобы прерванный `pnpm pack` не оставлял грязные файлы в двухуровневых каталогах шаблонов. |
| Защита smoke-сборки | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | Заменить устаревшую проверку `^src\/` на `^(apps\|packages\|scripts\|tests\|monitor)\/`; поддержать одинарные кавычки и `export ... from` в `check-exports.ts`. |
| Согласованность dist-tag | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | Использовать единое регулярное выражение пререлизов `/-(alpha\|beta\|rc\|next)\./i` с откатом на `"next"`. |
| Фиксация Dockerfile | `recipes/python/docker-python/overlays/*/Dockerfile:3` | Зафиксировать `ghcr.io/astral-sh/uv:<version>` вместо `:latest`; выровнять Node Dockerfile там, где Nuxt требует `22.22+`. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** Определена в §3.5.
- **`schema/discovery-response.schema.json`:** Удалить.
- **`schema/info.schema.json`:** Обновить до `INFO_SCHEMA_VERSION = 5` (удалить `projectTypes` и `capabilities`).
- **`schema/outdated.schema.json`:** Расширить enum `entries[].field` до `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json`:** Добавить схему манифеста `"python"` наряду с `"npm"` и `"go"`.
- **`schema/doctor.schema.json`:** Добавить опциональные `"python"` (`PythonEnvironmentReport`), `"stack"` и `project.diagnostics` (`StructureDiagnostic[]`).
- **`schema/create-result.schema.json`:** Разрешить `postGenerate.packageManager` отражать Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - Добавить верхнеуровневый `permissions: { contents: read }`.
  - Зафиксировать все GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) на неизменяемых commit SHA.
  - Добавить настройку Python + `uv` и запускать `pnpm test:python` наряду с `pnpm test:go`.
  - Устранить дублирующиеся прогоны тестов `quick` и `test`; рассмотреть добавление триггера `pull_request` на `main` (наряду с `workflow_dispatch`), если требуются автоматические проверки PR.
- **`.github/workflows/publish.yml`:**
  - Добавить `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go` и `pnpm test:python` перед публикацией; удалить 3 избыточных запуска `pnpm build`; зафиксировать SHA экшенов.
- **Тестовая обвязка и покрытие Python:**
  - Изолировать `HOME` и `XDG_CONFIG_HOME` в модульных тестах CLI (и передавать явный `--config` / временное окружение в `contract-cli.test.ts`, чтобы снимки `preset --help` никогда не зависели от `XDG_CONFIG_HOME` хоста).
  - Добавить шаблоны/рецепты Python (`fastapi-api`, `python-worker`) в `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (включая `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs` и `tests/fixtures/projects/`.
  - Добавить новые тестовые файлы `[NEW]`: `tests/unit/project-check.test.ts` (движок структуры + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (проверяет отсутствие вызовов сети/tar до подтверждения), `tests/unit/python-toml.test.ts` (многострочный `]`, `#`-комментарии, extras, CRLF) и `tests/unit/registry-isolation.test.ts`.
- **Чек-лист синхронизации документации:** Обновить `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc` и `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Удалить:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 файлов констант Discovery, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` и 16 модульных тестов Discovery.
- **Редактировать:** Удалить `discovery` из core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), всех 46 файлов реестров экосистем, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json` и 15 частично затрагивающих discovery тестовых файлов + снимков справки.
- **Исправления безопасности и потери данных P0:**
  - Шлюз доверия к внешним рецептам до сети/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - Защита `install` в недоверенном `./zealakit.config.json` (`presets.ts`, `create.ts`) + разделение ошибок `EPERM`.
  - Ограничение путей `plan` в MCP + исправление `..foo` + очистка входных данных + восстановление `queue` (`apps/mcp/src/server.ts`).
  - Исправление парсера/редактора TOML для Python (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - Корневой `package.json` (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Шлюз верификации:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (все 10 tsconfig)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (с изолированными `HOME`/`XDG_CONFIG_HOME`)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Добавить / Обновить:**
  - Реализовать `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]` и обновить `apps/cli/src/doctor.ts` (включая исправление minor/patch semver в Node).
  - Перенести `adapters` и `detectors` в `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) и фильтровать `withDefaultRecipes` по `ecosystem`.
  - Извлечь общие хелперы `@zealakit/core/ecosystem` (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) и удалить прямые импорты CLI из пакетов экосистем.
  - Реализовать `goManifestAdapter.planMerges()`, исправления пререлизных версий Go, Redis в `docker-go.ts`, обработку ошибок `postGenerate` в Node, исправление `undefined` в `stringifyJsonDocument`, исправление CRLF/`$` в `insertAgentEntry`, исправление висячих символических ссылок в `commit.ts`, кэширование совместимости в `getInfo()` и синхронизировать `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - Добавить паритет Python в `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts` и `tests/unit/project-check.test.ts` `[NEW]`.
- **Шлюз верификации:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Добавить / Обновить:**
  - Переименовать `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - Написать `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]` и `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`); добавить инструмент MCP `check` `[NEW]`.
  - Стандартизировать вывод CLI `--json` через `apps/cli/src/json-output.ts` `[NEW]` и исправить `create --stack --json`.
  - Усилить `monitor/server.ts` + `monitor/index.html` (CSRF на `/api/refresh`, валидация `/api/versions` + ограниченный кэш, цели по манифестам, откат `.ts`-рецептов, блокировка параллелизма, SRI/CSP, промпты Oxlint/Python).
  - Обновить `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, фиксацию версий в Python Dockerfile и полную синхронизацию документации (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **Шлюз верификации (полный релизный набор):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
