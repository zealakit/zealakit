# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**Dokumentstatus:** Implementiert / Historisch (`1.0.0-beta.6` auf `feat/ai-agent-compliance-pivot`)  
**Zugehöriges BRD:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)  
**Repository:** `zealakit` (Root-Workspace)  
**Basis-Commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Konventionen:** ESM `.js`-Imports, TypeScript `type`-Aliase (niemals `interface`), kebab-case-Dateinamen, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Notation:** Alle vorgeschlagenen neuen Dateien, Verzeichnisse, Befehle, Tools und Schemas sind mit `[NEW]` gekennzeichnet.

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

1. **Keine Kopplung an `discovery/` oder `profiles/`:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**` und `apps/cli/src/discovery/**` existieren in der Zielarchitektur nicht.
2. **Keine direkten CLI → Ecosystem-Imports:**
   - `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` aus [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14) entfernen; Projektnamen über `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` validieren, das über `@zealakit/core/internal` bereitgestellt wird.
   - Direkte Imports von `detectGoEnvironment` und `detectPythonEnvironment` aus [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15) entfernen; einen `ToolchainDetector` pro Ecosystem in `Registry` über `@zealakit/core/ecosystem` registrieren und `detectToolchain(ecosystem, options)` aus core aufrufen.
   - Fest codierten `node`/`go`-Switch in [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92) entfernen; `--ecosystem` gegen `ECOSYSTEMS` (`"node" | "go" | "python"`) validieren.
3. **Workspace- & `tsconfig.json`-Abgleich:**
   - `"apps/mcp"`, `"tests"`, `"scripts"` und `"monitor"` zu `references` der Root-[tsconfig.json](../../../tsconfig.json) hinzufügen oder explizit dokumentieren, warum `pnpm-workspace.yaml` nur `packages/*` und `apps/*` umfasst (eine minimale private `"package.json"` hinzufügen oder `pnpm-workspace.yaml` auf `packages/*` und `apps/cli` beschränken, damit `apps/api` und `apps/mcp` nicht ohne Manifeste auf `apps/*` passen).
   - Irreführendes Root-Feld `"types"` aus [package.json](../../../package.json#L118) entfernen (`"types"` strikt innerhalb von `exports["./api"]` belassen, da `"."` das CLI-Binary ausführt).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Bereich | Exakte Pfade | Anzahl |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` & `constants/index.ts`:**
   - `DEFAULT_UI_FRAMEWORK_PREFERENCE` und `DefaultUiFrameworkPreference` aus `ui-frameworks.ts` entfernen; `UI_FRAMEWORKS` und `UiFramework` beibehalten.
   - Nur `ecosystems.js`, `recipe-categories.js`, `scopes.js` und `ui-frameworks.js` in `constants/index.ts` behalten.
2. **`packages/core/src/types.ts`:**
   - Import von `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable` und `RecipeConfig.discovery` entfernen.
3. **`packages/core/src/client.ts` & `packages/core/src/index.ts` & `apps/api/src/index.ts`:**
   - `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()` sowie alle `./discovery/api/index.js`- und `DiscoveryAnswers`-Exporte entfernen.
   - `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold` und `project` beibehalten.
4. **`packages/core/src/internal.ts`:**
   - Discovery-Konstanten (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), `./discovery/api/index.js`-Exporte, `./discovery/index.js`-Exporte, `./profiles/index.js`-Exporte sowie `getCapabilityMetadata` / `getProjectTypeMetadata` entfernen.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - `INFO_SCHEMA_VERSION = 5 as const` erhöhen.
   - `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}` und die zugehörigen Filter-/Abfragefunktionen entfernen.
6. **Ecosystem-Registries (46 Dateien):**
   - Eigenschaften `discovery: { ... }` / `discoverable: false` entfernen aus:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 Templates) + 28 Recipe-Dateien in `packages/ecosystem-node/src/registry/recipes/*.ts` (`hint` in `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts` und `writeDocsProfile` in `docs.ts` beibehalten).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 Templates) + 9 Recipe-Dateien in `packages/ecosystem-go/src/registry/recipes/*.ts` (`writeDocsProfile` in `docs-go.ts` beibehalten).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` in `fastapi-api` & `python-worker`) + 6 Recipe-Dateien in `packages/ecosystem-python/src/registry/recipes/*.ts` (`writeDocsProfile` in `docs-python.ts` beibehalten).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: Startblock `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability` entfernen und Root-/Create-/Info-Beschreibungen aktualisieren.
   - `create.ts`: `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession` und `session.feedback` entfernen. Explizite Ablehnung beibehalten, falls jemand `--discover` übergibt, oder die Entfernung in `CHANGELOG.md` dokumentieren.
   - `prompts.ts`: `promptCreationMode()` und `runDiscoveryPrompts` entfernen; `runInteractivePrompts()` gibt `Promise<ScaffoldConfig | null>` direkt aus der manuellen Template-/Recipe-Auswahl zurück.
   - `options.ts`, `stack.ts`, `info.ts`: Optionen `discover`, `projectType`, `capability` und Formatierungszweige entfernen.
8. **MCP & Scripts & Tests & Docs:**
   - `apps/mcp/src/server.ts`: `ZealakitApiError`, `list_templates.inputSchema.properties.discovery` und das Tool `recommend` entfernen (ersetzt durch `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: die 2 Smoke-Cases `create --discover --json` (L211–260) durch Smoke-Cases für `create --dry-run --json`, `create --json` und `check --json` ersetzen.
   - `schema/info.schema.json`: `projectTypes` und `capabilities` entfernen.
   - Die 15 teilweise testenden Testdateien (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) bearbeiten und `tests/fixtures/help/{root,create,info}.txt` neu generieren.
   - `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` aktualisieren und einen Abschnitt `## Breaking` zu `CHANGELOG.md` hinzufügen.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` und `scripts/sync-shared-skills.ts`
- `writeDocsProfile`-Aufrufe in `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (`discoverManifests`-Dependency-Scanner)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- Recipe `hint: "Recommended"` in `oxc.ts`, `hookform-zod.ts` und `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) und Stack-`zealakit.json` (`schemaVersion: 2`) bleiben unverändert und zu 100 % lesbar; bestehende `v1.0.0-beta.4`- / `v1.0.0-beta.5`-Projekte funktionieren weiterhin mit `add`, `check`, `doctor` und `outdated`.
- `INFO_SCHEMA_VERSION` wird sauber von `4` → `5` hochgezählt; `CHANGELOG.md` und `docs/stability.md` dokumentieren die inkompatible Entfernung von `discovery`, `--discover`, `recommend`, `ZealakitApiError` und den `info`-v4-Discovery-Feldern.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

`packages/core/src/project/check.ts` `[NEW]` erstellen (wobei `packages/core/src/project/checks.ts` als dünner Kompatibilitäts-Re-Export erhalten bleibt oder Aufrufer sauber migriert werden). Es läuft standardmäßig **schreibgeschützt und offline** — ohne Temp-Dir-Staging, ohne Netzwerkaufrufe, ohne Paketmanager-Installationen — sofern nicht explizit `--fix` oder `--trust-external` angefordert wird.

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

Optionale deklarative Regeln in `TemplateConfig` und `RecipeConfig` in `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

Bei Weglassen werden die Regeln automatisch aus dem Template-Verzeichnis, `shared/` + `overlays/<overlayId>/` des Recipes, `scaffold/agent-entry.md`, `.agents/skills/*`, Manifest-Abhängigkeiten/-Skripten und `.env.example` abgeleitet.

### 3.2 Deterministic Rule Catalog

| Code | Kategorie | Standard-Schweregrad | Prüflogik | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | Weder `zealakit.json` (v1) noch Stack v2 vorhanden; gibt `isZealakitProject: false` zurück. | `false` | `zealakit.json` gemäß `schema/zealakit.schema.json` initialisieren oder wiederherstellen. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` schlägt bei JSON- oder Schema-Prüfung fehl. | `false` | Ungültige Felder in `zealakit.json` korrigieren. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` nicht in der aktiven Registry. | `false` | `zealakit` aktualisieren oder `template`-ID in `zealakit.json` prüfen. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | Recipe-ID in `manifest.recipes` nicht registriert (integriert oder geladenes externes Recipe). | `false` | `--trust-external` übergeben, falls extern, oder `zealakit` aktualisieren. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | Installiertes `zealakit` auf `>= <kitVersion>` aktualisieren. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | `github:`-Eintrag in `externalRecipes` hat kein `sha`. | `false` | Erneut anwenden oder Commit-`sha` in `zealakit.json` fixieren. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | Vorhandensein von geleakten `overlays/`, `shared/`, `scaffold/` oder verirrter `pnpm-workspace.yaml`. | `false` | Geleakten Kit-Metadatenpfad `<path>` entfernen. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` und Top-Level-`src/` existiert (z. B. `nuxt`). | `false` | Dateien aus `src/` nach `<srcDir>/` verschieben und `src/` entfernen. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | Beliebiger Symlink im Projekt löst außerhalb von `fs.realpathSync(root)` auf. | `false` | Ausbrechenden Symlink `<path>` durch In-Root-Ziel oder echte Datei ersetzen. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | Erwartete Recipe-Datei fehlt (normalisiert sowohl Root- als auch verschachtelte `_gitignore` → `.gitignore`). | `false` | `<path>` per `zealakit add <recipe> --overwrite-files` oder manueller Kopie wiederherstellen. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | `structure.requiredFiles`, `requiredDirs` oder `forbiddenPaths` von Template/Recipe verletzt. | `false` | `<path>` gemäß Strukturvertrag von Template/Recipe erstellen/entfernen. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | `.cursor` existiert ohne `.agents`, oder `.agents` ist kein echtes Verzeichnis innerhalb von Root. | `false` | Verzeichnis `.agents/` erstellen und `.cursor -> .agents` neu verlinken. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` fehlt, ist kein Symlink, Ziel `!== ".agents"` oder löst außerhalb von `realRoot` auf. | `true` | `zealakit check --fix` oder `ln -sfn .agents .cursor` ausführen. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | `AGENTS.md` oder `CLAUDE.md` fehlt, obwohl Template/Recipes Agent-Docs erwarten. | `false` | `AGENTS.md` / `CLAUDE.md` aus Template wiederherstellen. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | Nicht-leere Zeilen von `<recipe>/scaffold/agent-entry.md` fehlen in `AGENTS.md` / `CLAUDE.md`. | `true` | `zealakit check --fix` ausführen, um fehlenden Recipe-Eintrag in `<doc>` einzufügen. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | Template-/Recipe-`.agents/skills/<name>/SKILL.md` fehlt in `.agents/skills/` des Projekts. | `true` | `zealakit check --fix` ausführen, um Skill `<name>` wiederherzustellen. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | `docs`/`docs-go`/`docs-python` angewendet, aber `.agents/skills/repo-docs/profile.json` oder `scripts/check-docs.mjs` fehlt/ist ungültig. | `true` | `zealakit check --fix` ausführen, um `scripts/check-docs.mjs` wiederherzustellen / `profile.json` zu reparieren. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | Ecosystem-Manifest (`package.json`, `go.mod` oder `pyproject.toml`) fehlt. | `false` | Fehlendes Manifest `<path>` wiederherstellen. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Deklarierte Abhängigkeit aus angewendetem Recipe fehlt in `package.json` / `go.mod` / `pyproject.toml`. | `false` | `<pkg>` (`<range>`) zu `<manifestPath>` hinzufügen oder `zealakit add` ausführen. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Durch angewendetes Recipe deklariertes Skript fehlt in `package.json`. | `false` | Skript `<name>` zu `package.json` hinzufügen. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | `node_modules` / `go.sum` / `.venv` fehlt (über `adapter.dependencyStatus`). | `false` | `<pm> install` / `go mod tidy` / `uv sync` ausführen. |
| `ENV_FILE_MISSING` | `env` | `warn` | `.env.example` existiert, `.env` nicht. | `false` | `cp .env.example .env` ausführen und Secrets eintragen. |
| `ENV_KEY_MISSING` | `env` | `warn` | In `.env.example` (oder `structure.requiredEnvKeys`) deklarierter Schlüssel fehlt in `.env` (oder `.env.example`). | `false` | `<KEY>=` zu `.env` hinzufügen (niemals echte Secrets committen). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` führt **nur** Korrekturen aus, bei denen `autoFixable === true` gilt:

1. `AGENT_CURSOR_SYMLINK_INVALID`: Ruft `ensureCursorAgentsSymlink(root)` auf (prüft zuerst, ob `.agents` ein echtes Verzeichnis innerhalb von Root ist; gibt bei `EPERM`/`EACCES` den Hinweis auf den Windows-Entwicklermodus aus).
2. `AGENT_ENTRY_MISSING`: Ruft `insertAgentEntry()` auf (mit Callback-Replacer + CRLF-Normalisierung), um fehlende Zeilen aus `scaffold/agent-entry.md` an bestehende `AGENTS.md` / `CLAUDE.md` anzuhängen.
3. `AGENT_SKILL_MISSING`: Kopiert fehlende `.agents/skills/<name>/`-Verzeichnisse aus den Kit-Template-/Recipe-Quellen unter Verwendung von `assertStagingRealPath`-Sicherheitsprüfungen vor dem Schreiben.
4. `AGENT_DOCS_PROFILE_INVALID`: Kopiert fehlende `scripts/check-docs.mjs` über `copyDocsChecker(root)` (überschreibt niemals eine benutzerdefinierte `profile.json`).

**Sicherheitsvorkehrung:** Befindet sich das Ziel in einem unsauberen Git-Arbeitsverzeichnis (`git status --porcelain` nicht leer), verweigert `--fix` Änderungen, sofern nicht `--force` übergeben wird. Nach Anwendung der Korrekturen wird `checkProject` erneut ausgeführt, sodass `summary` und `ok` den Zustand nach der Korrektur widerspiegeln.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Befehl (`apps/cli/src/check.ts` `[NEW]`):** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Unterstützt Einzelprojekte (`zealakit.json` v1) und Stack-Workspaces (`zealakit.json` v2): prüft alle Mitglieder in `stack` (Rückgabe von `stack: Record<string, ProjectCheckReport>`) oder filtert nach `--app <name>`.
  - **Exit-Codes:** `0`, wenn `ok === true` (wenn `isZealakitProject === false`, gibt `check` `MANIFEST_MISSING` mit `severity: "error"` aus, sodass `ok === false` und der Exit-Code `3` ist); `3`, wenn `summary.errors > 0` oder (`strict && summary.warnings > 0`); `2` bei ungültigen Flags / unbekanntem `--app`; `1` bei internen Fehlern.
- **Verhältnis zu `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` prüft **lokale Laufzeit-Toolchains** (`node`, `go`, `python`) **und** ruft den aktualisierten `checkProject`- / Stack-Check auf, wenn man sich in einem Zealakit-Projekt befindet (außerhalb eines Zealakit-Projekts schlägt `doctor` NICHT bei `MANIFEST_MISSING` fehl, wodurch `doctor` für frische Workstation-Prüfungen nutzbar bleibt).
  - Node-Versionsvergleich in `doctor.ts:55-64` korrigieren, um vollständiges `major.minor.patch` gegen `engines.node` (`>=22.12.0`) zu parsen.
  - `schema/doctor.schema.json` aktualisieren, um `python`, `stack` und optionales `diagnostics: StructureDiagnostic[]` innerhalb von `project` aufzunehmen.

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

Derzeit dokumentiert `.agents/skills/zealakit/SKILL.md` die **Wartung des Zealakit-Repositorys selbst**. Um einen sauberen Consumer-Skill ohne Namenskollision auszuliefern:

1. `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` umbenennen und Verweise in [AGENTS.md](../../../AGENTS.md#L8-L9) sowie `.agents/rules/zealakit.mdc` aktualisieren.
2. Consumer-Skill unter `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` erstellen:
   - `"skills"` zu `"files"` in der Root-[package.json](../../../package.json#L10-L33) hinzufügen.
   - `"userSkills": "skills"` in [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15) setzen.
   - `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`) hinzufügen, das `skills/zealakit/` nach `<dir>/.agents/skills/zealakit/` kopiert und den Symlink `.cursor -> .agents` sicherstellt.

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

| Tool | Schreibend | Schlüsselargumente | Verhalten & Härtung |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | `discovery`-Parameter entfernt; unbekannte Schlüssel entfernt. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | Unbekannte Schlüssel vor `getRecipes` entfernt. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **Ruft jetzt `resolveInsideRoot(root, config.projectName)`** vor `zealakit.scaffold.plan` auf, sodass `../../etc` `destinationExists` nicht sondieren kann. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | Erfordert `confirm === true` und `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Standard `dryRun: true`; über `resolveInsideRoot` eingegrenzt. |
| `check` `[NEW]` | `true` (bei `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | Standard `strict: false, fix: false`; über `resolveInsideRoot` eingegrenzt; führt `zealakit.project.check` aus. |
| `doctor` | `false` | `projectDir?` | Über `resolveInsideRoot` eingegrenzt. |
| `outdated` | `false` | `projectDir?` | Über `resolveInsideRoot` eingegrenzt. |

Weitere MCP-Server-Korrekturen in [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts):

1. Präfixprüfung in `resolveInsideRoot` korrigieren (`L70`, `L79`): `rel.startsWith("..")` durch `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`ersetzen (damit`..foo` funktioniert).
2. Fehlendes `root`-Verzeichnis in `resolveInsideRoot` (`L75-77`) mit `ToolError` statt rohem `ENOENT` behandeln.
3. Unbekannte Eigenschaften in `validateInputSchema` (`L270-301`) entfernen, indem ein neues Objekt zurückgegeben wird, das nur `schema.properties`-Schlüssel enthält, wodurch `args as never`-Casts (`L111`, `L126`) entfallen.
4. `message.jsonrpc === "2.0"` und `id`-Typ (`string | number | null`) in `handleMessage` (`L327-337`) validieren.
5. Rejections innerhalb der `queue`-Promise-Kette abfangen (`L404-414`) und `options.input.on("error", ...)` anhängen, damit ein einzelnes `EPIPE` den Stream nicht dauerhaft blockiert.
6. Einen inkrementellen `bufferBytes`-Zähler pflegen, statt bei jedem Chunk `Buffer.byteLength(buffer, "utf8")` aufzurufen (`L423`, `L440`).
7. Den rohen Host-Dateisystempfad von `root` aus `initialize.instructions` (`L348`) weglassen.

### 4.4 Standardized CLI `--json` Envelope

`apps/cli/src/json-output.ts` `[NEW]` erstellen:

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

Regeln für `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate` und `preset list`:

- Wenn `--json` übergeben wird, gehen **null** Klartext-Fehler oder -Warnungen an `stderr`; alle Fehlschläge rufen `emitJsonError(code, messages)` auf `stdout` mit dem entsprechenden `ExitCode` auf (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493) korrigieren: `--stack`-Konflikte _vor_ `applyPreset` prüfen, aufgelöste `options` (einschließlich `pm`, `install`, `git` und `yes: json ? true : options.yes`) an `runStackCreate` übergeben und [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) korrigieren, sodass `ExitCode.INTERNAL` `"internal"` statt `"validation"` ausgibt.
- Fehler-Envelopes von `recipe validate --json` und `preset list --json` auf `{ ok: false, error: { code, messages } }` angleichen.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Adapter & Toolchain-Detektoren pro Registry (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - `adapters: Map<EcosystemId, ManifestAdapter>` und `detectors: Map<EcosystemId, ToolchainDetector>` in `Registry` verschieben.
   - `clearRegistry()` leert `templateMap`, `recipeMap`, `adapterMap` und `detectorMap`.
   - JSDoc von `ZealakitOptions.ecosystems` in [client.ts](../../../packages/core/src/client.ts#L41-L45) aktualisieren, um die Isolierung pro Instanz über `AsyncLocalStorage` zu dokumentieren.
2. **Ecosystem-bezogene Defaults (`packages/core/src/registry/catalog.ts:112-118`):**
   - Signatur in `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` ändern und nach `recipe.ecosystem === ecosystem` filtern, wenn `ecosystem` angegeben ist (oder aus `template.ecosystem` in `plan.ts:88` ableiten).
3. **Schutz vor unbekannten Templates & Rückgabekonsistenz:**
   - In [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) und [validation/index.ts](../../../packages/core/src/validation/index.ts#L44) vorzeitig mit Validierungsfehlern zurückkehren, wenn `getTemplate(config.templateId)` `undefined` ist, bevor `getManifestAdapterForConfig` oder `validateProjectName` aufgerufen wird.
   - In [client.ts](../../../packages/core/src/client.ts#L226) `recipeIds: [...plan.config.recipeIds]` zurückgeben (entspricht `DiscoveryApi` und spiegelt aufgelöste Defaults/Abhängigkeiten wider).
   - Ungenutztes `ScaffoldConfig.targetDir` (`types.ts:175`) und ungenutzte `requiredBy`-Map (`resolve-recipes.ts:41,59-61`) entfernen.
   - `getPackageRoot()` und `getKitVersion()` in `packages/core/src/scaffold/paths.ts` lazy mit `try/catch` um `JSON.parse` auflösen, sodass fehlerhafte übergeordnete `package.json`-Dateien niemals den Modulimport zum Absturz bringen.
4. **Transformationen, Agent-Docs, Commit & Dateisicherheit:**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)): `"null"` für `undefined`-Array-Elemente ausgeben, Objekteinträge mit Wert `undefined` auslassen und prüfen, ob Root in `transform.json` ein Plain Object ist. `\r?\n` in `transformSource` unterstützen und leeres `marker: ""` ablehnen.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): Callback-Replacer `(_, m) => \`\${m}\${block}\``(verhindert`$&`/`$1`-Korruption) und `\r?\n`-Überschriften-Matcher verwenden, damit CRLF-Dateien niemals stillschweigend Einträge verlieren.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) und `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)): per `lstatSync` mit Abfangen von `ENOENT` / `ENOTDIR` statt `existsSync` prüfen (behandelt hängende Symlinks und reguläre Dateiziele sauber).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) & [add.ts](../../../packages/core/src/project/add.ts#L393): `fs.realpathSync(root)` statt lexikalischem `root` vergleichen (behebt macOS `/var` → `/private/var`).
   - Regeln für `_gitignore` (Root + verschachtelt) und `vendor` / `TEMPLATE_SKIP_NAMES` in einem gemeinsamen Helper zusammenführen, der von `inventory.ts`, `copy.ts` und `check.ts` genutzt wird.
   - In `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)) `assertStagingSymlinksSafe(targetDir)` nach **jedem** `copyRecipe` aufrufen; `assertStagingRealPath` auf dem Ziel in `copyDocsChecker` prüfen.
   - Rollback von `applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) und Bereinigung in `stack.ts:299` in `try/catch` einschließen; `readStackManifest` (`stack.ts:322-339`) gegen Nicht-Array-/Primitive-Elemente härten; Bracket-Lookups auf Plain Objects durch `Object.hasOwn` / `Object.create(null)` ersetzen (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - `checkRecipeCompatibility` pro `getInfo()`-Aufruf cachen (`info/queries.ts`) und `buildScaffoldPlan` einmalig in `planAddRecipes` (`add.ts:226-232`) wiederverwenden.

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Diese gemeinsamen Primitive aus [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) exportieren und die 3×/6×-Duplikate in `ecosystem-node`, `ecosystem-go` und `ecosystem-python` entfernen:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - Ruft `resolveStagingPath(targetDir, relativePath)` auf, prüft `assertStagingRealPath` auf dem tiefsten existierenden Vorfahren **vor** `fs.mkdirSync(dir, { recursive: true })`, prüft `assertStagingRealPath(targetDir, dir)` und prüft `lstatSync(file)` (falls vorhanden, darf es kein Symlink sein und `assertStagingRealPath(targetDir, file)` muss bestehen) **vor** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - Eine einzige Implementierung, die `appendEnvExample` (`ecosystem-node`) und beide Kopien von `appendEnvSection` (`ecosystem-go`, `ecosystem-python`) unter Verwendung der Sicherheit von `writeStagedFile` ersetzt.
3. **`runProcess` & `resolveExecutable(name)` & `ToolchainStatus`:**
   - `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (entfernt Windows-PATH-Anführungszeichen, priorisiert `.cmd`/`.exe`/`.bat` über `PATHEXT` vor POSIX-Skripten ohne Erweiterung) und `defaultRunCommand` → `runProcess` (behandelt `.cmd`/`.bat` unter Windows sicher, begrenzt stdout/stderr-Puffer und löst bei Timeout sofort auf, selbst wenn Kindprozesse Pipes offen halten) migrieren.
   - `registerToolchainDetector(ecosystem, detector)` exportieren, damit `doctor` registrierte Detektoren abfragt, ohne Ecosystem-Pakete direkt zu importieren.
   - Eine Laufzeit-Allowlist-Prüfung für `PackageManager` (`npm | pnpm | yarn | bun`) in `ecosystem-node/src/manifest/adapter.ts` vor dem Spawnen erzwingen.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - Fragiles zeilenweises Scannen in `packages/ecosystem-python/src/toml.ts` durch einen echten TOML-Parser (`smol-toml` oder `@iarna/toml` in den Workspace-Deps von core/python) für präzises Lesen + einen kommentarbewahrenden chirurgischen Array-Updater ersetzen (entfernt `#`-Kommentare vor dem Extrahieren von Strings, behandelt Inline-Schließung `]` auf der letzten Elementzeile, unterstützt `[project] # comment` sowie einfach zitierte Strings und bewahrt CRLF).
  - `recipeRequirements` in `packages/ecosystem-python/src/manifest/adapter.ts:58-72` korrigieren, um PEP-508-Namen + sortierte Extras (`psycopg[binary]` vs. `psycopg[pool]`, Groß-/Kleinschreibung ignorierend) für Konflikterkennung und Deduplizierung zu normalisieren.
  - `packages/ecosystem-python/src/detect.ts` auf einen asynchronen DI-`ToolchainDetector` aktualisieren, der `ToolchainStatus` + `issues[]` mit Timeout und Windows-Shim-Unterstützung zurückgibt.
  - Reservierte Python-Paketnamen und reservierte Windows-Gerätenamen (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) in `validateProjectName` aller 3 Ecosystems ablehnen.
- **Go (`packages/ecosystem-go/`):**
  - `goManifestAdapter.planMerges(config)` implementieren, das `recipe.manifest.goModules` mit Konflikterkennung zwischen Recipes liest.
  - `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) erweitern, um erforderliche `goModules` in `go.mod` und Agent-Docs (`AGENTS.md` / `CLAUDE.md`) zu validieren.
  - `version.ts:7-31` korrigieren: `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) verankern und Vorabversionen in `extractGoVersionLabel` (`go1.24rc1`) zulassen.
  - `modulePathForProject` (`manifest/adapter.ts:24-26`) korrigieren, um auf `.` im **ersten** Pfadsegment (`firstSegment.includes(".")`) statt irgendwo in `projectName` zu prüfen.
  - `mergeGoSum` (`registry/recipes/shared.ts:45-48`) korrigieren, um `assertStagingRealPath` _vor_ `fs.readFileSync` aufzurufen.
  - `redis`-Service & `REDIS_URL`-Unterstützung zu `docker-go.ts` hinzufügen.
- **Node (`packages/ecosystem-node/`):**
  - Lesen/Parsen/Schreiben von `package.json` in `postGenerate` in `try/catch` einschließen (gibt `{ status: "failed", message }` gemäß `ManifestAdapter`-Vertrag zurück) und die Semver-Regex (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`) verankern.
  - Feldübergreifende Konfliktprüfung zwischen `dependencies` und `devDependencies` in `planPackageMerges` (`package-plan.ts:34-75`) hinzufügen.
  - `JSON.parse`-Ausgaben mit `isJsonObject` in `oxc.ts`, `biome.ts` und `define.ts` validieren und Callback-Replacer in `define.ts`-Transformationen verwenden.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **Vertrauensschranke für externe Recipes (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - Parsen (`parseExternalSpec` + Cache-Treffer-Prüfung) von Netzwerk-Fetch/Tar-Entpacken (`resolveExternalRecipe`) trennen.
   - Nur wenn ungecachte `github:`-Specs existieren: `--trust-external` in nicht-interaktiven/`--json`-Läufen verlangen oder interaktiv mit `initialValue: false` in **beiden**, `create.ts` und `add.ts`, **vor** dem Aufruf von `fetch` oder `tar` abfragen.
   - Flag `--trust-external` zu `zealakit outdated` und `zealakit check` hinzufügen (ungecachte `github:`-Specs niemals implizit abrufen).
   - In `external.ts`: `.` und `..` in `GITHUB_NAME` ablehnen; `response.body` mit einem harten Byte-Zähler streamen, der bei `maxArchiveBytes` abbricht (verhindert Chunked-OOM-DoS); `p`-, `b`-, `c`-, `s`-Tar-Einträge und Zeilenumbrüche in `tar -tzf` ablehnen; `--no-same-permissions --no-same-owner` an `tar -xzf` übergeben; Windows-Pfade in `isExternalRecipeSpec` erkennen.
   - In `apps/cli/src/external.ts`: kollidierende Recipes nicht in die zurückgegebene Liste einfügen (`L53`) und doppelte externe Recipe-IDs ablehnen.
   - In `packages/core/src/recipes/data.ts`: PEP-508-URL/VCS/`file://`-Blockierung für externe Python-Recipes und `go.mod`-Direktiven-/Replace-Injection-Blockierung für externe Go-Recipes hinzufügen.
2. **`install`-Schutz in Projektkonfiguration & Preset-Korrekturen (`apps/cli/src/presets.ts`, `create.ts`):**
   - `install: true` und `git: true` aus projektlokaler `./zealakit.config.json` (`defaults` oder Projekt-Presets) bei nicht-interaktiver Ausführung ignorieren, sofern `--install` / `--git` nicht explizit über die CLI übergeben wird.
   - In `readConfigFile` (`presets.ts:51-58`) `fs.readFileSync`-Fehler (`EPERM`/`EACCES`) von `JSON.parse`-Fehlern trennen und JSON-Wurzeln ablehnen, die keine Plain Objects sind.
   - `defaults.packageManager` neben `defaults.pm` unterstützen; veraltete `presets.json` in `removePreset` erst _nach_ erfolgreichem `writeUserPresets` löschen.
3. **Monitor-Server & UI (`monitor/server.ts`, `monitor/index.html`):**
   - `isAllowedMutationRequest(req)` bei `POST /api/refresh` verlangen (CSRF-Schutz) und `content-type`-Prüfung verschärfen (`=== "application/json"` oder `application/json; charset=utf-8`).
   - Paketnamen bei `GET /api/versions?name=` validieren (npm-Namens-Regex, `..` / Path Traversal ablehnen) und Größe von `registryCache` begrenzen (LRU / max. 500 Einträge).
   - `latestPatch` / `latestMinor` pro `(package, declaredVersion)`-Schlüssel berechnen, statt die Baseline des ersten Manifests über alle Manifeste hinweg zu cachen.
   - Recipe-`.ts`-Dateien bei fehlgeschlagenen Massenaktualisierungen sichern und zurückrollen (Rollback), `lockfileSynced: true` nicht für Recipe-`.ts`-Bearbeitungen setzen, einen In-Memory-Mutations-Mutex-Lock hinzufügen und HTTP `400` / `413` für Validierungs-/Body-Size-Fehler statt `500` zurückgeben.
   - `AbortSignal.timeout(10_000)` + Parallelitätslimit (8) zu npm-Fetches hinzufügen; SRI `integrity` + `Content-Security-Policy` für Pico CSS hinzufügen; gescopte `npmjs.com`-Links (`@scope/pkg`) korrigieren; veraltete `Biome`-KI-Prompts auf `Oxlint + Oxfmt` + Python-Ecosystem-Pakete aktualisieren.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Punkt | Datei | Exakte Korrektur |
| :-- | :-- | :-- |
| Versionsabgleich | `package.json:3`, `CHANGELOG.md` | `version` auf `1.0.0-beta.6` erhöhen, Release Notes für `1.0.0-beta.5` / `1.0.0-beta.6` hinzufügen, veraltetes `pnpm fmt` durch `pnpm format` ersetzen. |
| Root-`types`-Bug | `package.json:118` | Top-Level `"types": "./dist/types/apps/api/src/index.d.ts"` entfernen (`types` bleiben unter `exports["./api"].types`). |
| Tarball-Bloat & Files | `package.json:10-33`, `.npmignore` | `"skills"` und `"!dist/**/*.map"` zu `files` hinzufügen (spart ~1,72 MB); `.npmignore`-Ausschlüsse mit `package.json` synchronisieren. |
| Dotfiles `.gitignore` | `.gitignore:18` | `/templates/*/_gitignore` → `/templates/**/_gitignore` ändern, damit ein unterbrochenes `pnpm pack` niemals schmutzige Dateien in 2-stufigen Template-Verzeichnissen hinterlässt. |
| Pack-Smoke-Guard | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | Veraltete `^src\/`-Prüfung durch `^(apps\|packages\|scripts\|tests\|monitor)\/` ersetzen; einfache Anführungszeichen & `export ... from`-Imports in `check-exports.ts` unterstützen. |
| Dist-Tag-Konsistenz | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | Exakte Vorabversions-Regex `/-(alpha\|beta\|rc\|next)\./i` mit Fallback auf `"next"` gemeinsam nutzen. |
| Dockerfile-Pins | `recipes/python/docker-python/overlays/*/Dockerfile:3` | `ghcr.io/astral-sh/uv:<version>` statt `:latest` pinnen; Node-Dockerfiles angleichen, wo Nuxt `22.22+` erfordert. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** Definiert in §3.5.
- **`schema/discovery-response.schema.json`:** Löschen.
- **`schema/info.schema.json`:** Auf `INFO_SCHEMA_VERSION = 5` aktualisieren (`projectTypes` und `capabilities` entfernen).
- **`schema/outdated.schema.json`:** Enum `entries[].field` auf `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]` erweitern.
- **`schema/recipe.schema.json`:** Manifest-Schema `"python"` neben `"npm"` und `"go"` hinzufügen.
- **`schema/doctor.schema.json`:** Optionales `"python"` (`PythonEnvironmentReport`), `"stack"` und `project.diagnostics` (`StructureDiagnostic[]`) hinzufügen.
- **`schema/create-result.schema.json`:** `postGenerate.packageManager` erlauben, Go/Python widerzuspiegeln (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - Top-Level `permissions: { contents: read }` hinzufügen.
  - Alle GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) auf unveränderliche Commit-SHAs pinnen.
  - Python + `uv`-Setup hinzufügen und `pnpm test:python` neben `pnpm test:go` ausführen.
  - Doppelte `quick`- vs. `test`-Testläufe eliminieren; ggf. `pull_request`-Trigger auf `main` (neben `workflow_dispatch`) hinzufügen, falls automatische PR-Prüfungen gewünscht sind.
- **`.github/workflows/publish.yml`:**
  - `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go` und `pnpm test:python` vor dem Veröffentlichen hinzufügen; 3 redundante `pnpm build`-Ausführungen entfernen; Action-SHAs pinnen.
- **Test-Harness & Python-Abdeckung:**
  - `HOME` und `XDG_CONFIG_HOME` in CLI-Unit-Tests isolieren (und explizites `--config` / Temp-Env in `contract-cli.test.ts` übergeben, sodass `preset --help`-Snapshots niemals von hostseitigem `XDG_CONFIG_HOME` abhängen).
  - Python-Templates/-Recipes (`fastapi-api`, `python-worker`) zu `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (einschließlich `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs` und `tests/fixtures/projects/` hinzufügen.
  - Neue Testdateien `[NEW]` hinzufügen: `tests/unit/project-check.test.ts` (Structure-Engine + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (verifiziert null Netzwerk-/Tar-Aufrufe vor Bestätigung), `tests/unit/python-toml.test.ts` (mehrzeiliges `]`, `#`-Kommentare, Extras, CRLF) und `tests/unit/registry-isolation.test.ts`.
- **Dokumentations-Sync-Checkliste:** `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc` und `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` aktualisieren.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Löschen:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 Discovery-Konstantendateien, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` und 16 Discovery-Unit-Tests.
- **Bearbeiten:** `discovery` aus Core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), allen 46 Ecosystem-Registry-Dateien, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json` und den 15 teilweise testenden Testdateien + Hilfe-Snapshots entfernen.
- **P0-Sicherheits- & Datenverlust-Fixes:**
  - Vertrauensschranke für externe Recipes vor Netzwerk/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - `install`-Schutz für nicht vertrauenswürdige `./zealakit.config.json` (`presets.ts`, `create.ts`) + `EPERM`-Fehlertrennung.
  - MCP-`plan`-Pfadbeschränkung + `..foo`-Fix + Input-Stripping + `queue`-Wiederherstellung (`apps/mcp/src/server.ts`).
  - Python-TOML-Parser/-Editor-Fix (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - Root-`package.json` (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Verifizierungs-Gate:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (alle 10 tsconfigs)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (mit isoliertem `HOME`/`XDG_CONFIG_HOME`)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Hinzufügen / Aktualisieren:**
  - `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]` implementieren und `apps/cli/src/doctor.ts` aktualisieren (einschließlich Node-Semver-Minor/Patch-Fix).
  - `adapters` & `detectors` in `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) verschieben und `withDefaultRecipes` nach `ecosystem` filtern.
  - Gemeinsame `@zealakit/core/ecosystem`-Helper (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) extrahieren und direkte CLI-Imports aus Ecosystem-Paketen entfernen.
  - `goManifestAdapter.planMerges()`, Go-Prerelease-Versions-Fixes, `docker-go.ts` Redis, Node-`postGenerate`-Fehlerbehandlung, `stringifyJsonDocument`-`undefined`-Fix, `insertAgentEntry`-CRLF/`$`-Fix, `commit.ts`-Dangling-Symlink-Fix, `getInfo()`-Kompatibilitäts-Caching implementieren und `schema/{outdated,recipe,doctor,create-result}.schema.json` synchronisieren.
  - Python-Parität in `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts` und `tests/unit/project-check.test.ts` `[NEW]` hinzufügen.
- **Verifizierungs-Gate:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Hinzufügen / Aktualisieren:**
  - `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` umbenennen.
  - `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]` und `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`) verfassen; MCP-Tool `check` `[NEW]` hinzufügen.
  - CLI-`--json`-Ausgabe über `apps/cli/src/json-output.ts` `[NEW]` standardisieren und `create --stack --json` korrigieren.
  - `monitor/server.ts` + `monitor/index.html` härten (CSRF auf `/api/refresh`, `/api/versions`-Validierung + begrenzter Cache, Ziele pro Manifest, Recipe-`.ts`-Rollback, Parallelitäts-Lock, SRI/CSP, Oxlint/Python-Prompts).
  - `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, Python-Dockerfile-Pins und vollständige Dokumentationssynchronisierung (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`) aktualisieren.
- **Verifizierungs-Gate (Vollständige Release-Suite):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
