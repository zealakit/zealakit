# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**Estado del documento:** Implementado / Histórico (`1.0.0-beta.6` en `feat/ai-agent-compliance-pivot`)  
**BRD complementario:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md)  
**Repositorio:** `zealakit` (espacio de trabajo raíz)  
**Commit base:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Convenciones:** Importaciones ESM `.js`, alias `type` de TypeScript (nunca `interface`), nombres de archivo en kebab-case, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Notación:** Todos los archivos, directorios, comandos, herramientas y esquemas nuevos propuestos están marcados con `[NEW]`.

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

1. **Cero acoplamiento con `discovery/` o `profiles/`:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**` y `apps/cli/src/discovery/**` no existen en la arquitectura objetivo.
2. **Cero importaciones directas de CLI → Ecosystem:**
   - Eliminar `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` de [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14); validar los nombres de proyecto mediante `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` expuesto a través de `@zealakit/core/internal`.
   - Eliminar las importaciones directas de `detectGoEnvironment` y `detectPythonEnvironment` de [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15); registrar un `ToolchainDetector` por ecosistema en `Registry` mediante `@zealakit/core/ecosystem` e invocar `detectToolchain(ecosystem, options)` desde core.
   - Eliminar el switch codificado `node`/`go` en [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92); validar `--ecosystem` frente a `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **Alineación de Workspace y `tsconfig.json`:**
   - Añadir `"apps/mcp"`, `"tests"`, `"scripts"` y `"monitor"` a `references` del [tsconfig.json](../../../tsconfig.json) raíz, o documentar explícitamente por qué `pnpm-workspace.yaml` solo abarca `packages/*` y `apps/*` (añadir un `"package.json"` privado mínimo o limitar `pnpm-workspace.yaml` a `packages/*` y `apps/cli` para que `apps/api` y `apps/mcp` no coincidan con `apps/*` sin manifiestos).
   - Eliminar el campo raíz engañoso `"types"` de [package.json](../../../package.json#L118) (mantener `"types"` estrictamente dentro de `exports["./api"]`, ya que `"."` ejecuta el binario CLI).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Alcance | Rutas exactas | Cantidad |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` y `constants/index.ts`:**
   - Eliminar `DEFAULT_UI_FRAMEWORK_PREFERENCE` y `DefaultUiFrameworkPreference` de `ui-frameworks.ts`; conservar `UI_FRAMEWORKS` y `UiFramework`.
   - Conservar únicamente `ecosystems.js`, `recipe-categories.js`, `scopes.js` y `ui-frameworks.js` en `constants/index.ts`.
2. **`packages/core/src/types.ts`:**
   - Eliminar la importación de `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable` y `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts`, `packages/core/src/index.ts` y `apps/api/src/index.ts`:**
   - Eliminar `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()` y todas las exportaciones de `./discovery/api/index.js` + `DiscoveryAnswers`.
   - Conservar `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts`:**
   - Eliminar las constantes de Discovery (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), las exportaciones de `./discovery/api/index.js`, `./discovery/index.js`, `./profiles/index.js` y `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - Incrementar `INFO_SCHEMA_VERSION = 5 as const`.
   - Eliminar `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}` y las funciones de filtro/consulta correspondientes.
6. **Registros de ecosistemas (46 archivos):**
   - Eliminar las propiedades `discovery: { ... }` / `discoverable: false` de:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 plantillas) + 28 archivos de recetas en `packages/ecosystem-node/src/registry/recipes/*.ts` (conservar `hint` en `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts` y `writeDocsProfile` en `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 plantillas) + 9 archivos de recetas en `packages/ecosystem-go/src/registry/recipes/*.ts` (conservar `writeDocsProfile` en `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` en `fastapi-api` y `python-worker`) + 6 archivos de recetas en `packages/ecosystem-python/src/registry/recipes/*.ts` (conservar `writeDocsProfile` en `docs-python.ts`).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: eliminar el bloque de inicio `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability` y actualizar las descripciones de root/create/info.
   - `create.ts`: eliminar `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession` y `session.feedback`. Mantener un rechazo explícito si alguien pasa `--discover` o documentar la eliminación en `CHANGELOG.md`.
   - `prompts.ts`: eliminar `promptCreationMode()` y `runDiscoveryPrompts`; `runInteractivePrompts()` devuelve `Promise<ScaffoldConfig | null>` directamente desde la selección manual de plantilla/receta.
   - `options.ts`, `stack.ts`, `info.ts`: eliminar las opciones `discover`, `projectType`, `capability` y sus ramas de formato.
8. **MCP, scripts, pruebas y documentación:**
   - `apps/mcp/src/server.ts`: eliminar `ZealakitApiError`, `list_templates.inputSchema.properties.discovery` y la herramienta `recommend` (reemplazada por `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: reemplazar los 2 casos de prueba smoke `create --discover --json` (L211–260) por casos smoke de `create --dry-run --json`, `create --json` y `check --json`.
   - `schema/info.schema.json`: eliminar `projectTypes` y `capabilities`.
   - Editar los 15 archivos de prueba parciales (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) y regenerar `tests/fixtures/help/{root,create,info}.txt`.
   - Actualizar `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` y añadir una sección `## Breaking` a `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` y `scripts/sync-shared-skills.ts`
- Llamadas `writeDocsProfile` en `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (escáner de dependencias `discoverManifests`)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `hint: "Recommended"` de recetas en `oxc.ts`, `hookform-zod.ts` y `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) y `zealakit.json` de stack (`schemaVersion: 2`) permanecen sin cambios y 100% legibles; los proyectos existentes de `v1.0.0-beta.4` / `v1.0.0-beta.5` siguen funcionando con `add`, `check`, `doctor` y `outdated`.
- `INFO_SCHEMA_VERSION` se incrementa limpiamente de `4` → `5`; `CHANGELOG.md` y `docs/stability.md` registran la eliminación incompatible de `discovery`, `--discover`, `recommend`, `ZealakitApiError` y los campos de discovery de `info` v4.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

Crear `packages/core/src/project/check.ts` `[NEW]` (manteniendo `packages/core/src/project/checks.ts` como una reexportación de compatibilidad ligera o migrando a los llamadores limpiamente). Se ejecuta en modo **solo lectura y sin conexión** por defecto —cero staging en directorios temporales, cero llamadas de red, cero instalaciones de gestores de paquetes— a menos que se solicite explícitamente `--fix` o `--trust-external`.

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

Reglas declarativas opcionales en `TemplateConfig` y `RecipeConfig` en `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

Cuando se omiten, las reglas se derivan automáticamente del directorio de la plantilla, `shared/` + `overlays/<overlayId>/` de la receta, `scaffold/agent-entry.md`, `.agents/skills/*`, dependencias/scripts del manifiesto y `.env.example`.

### 3.2 Deterministic Rule Catalog

| Código | Categoría | Severidad por defecto | Lógica de comprobación | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | No existe ni `zealakit.json` (v1) ni stack v2; devuelve `isZealakitProject: false`. | `false` | Inicialice o restaure `zealakit.json` conforme a `schema/zealakit.schema.json`. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` falla en la validación JSON o de esquema. | `false` | Corrija los campos inválidos reportados en `zealakit.json`. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` no está en el registro activo. | `false` | Actualice `zealakit` o verifique el id de `template` en `zealakit.json`. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | El id de receta en `manifest.recipes` no está registrado (integrado o externo cargado). | `false` | Pase `--trust-external` si es externa, o actualice `zealakit`. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | Actualice el `zealakit` instalado a `>= <kitVersion>`. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | La entrada `github:` en `externalRecipes` carece de `sha`. | `false` | Vuelva a aplicar o fije el `sha` del commit en `zealakit.json`. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | Presencia de `overlays/`, `shared/`, `scaffold/` filtrados o `pnpm-workspace.yaml` suelto. | `false` | Elimine la ruta de metadatos del kit filtrada `<path>`. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` y existe `src/` en el nivel superior (p. ej. `nuxt`). | `false` | Mueva los archivos de `src/` a `<srcDir>/` y elimine `src/`. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | Cualquier enlace simbólico dentro del proyecto se resuelve fuera de `fs.realpathSync(root)`. | `false` | Reemplace el enlace simbólico saliente `<path>` por un destino interno o archivo real. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | Falta un archivo de receta esperado (normaliza tanto `_gitignore` raíz como anidado → `.gitignore`). | `false` | Restaure `<path>` mediante `zealakit add <recipe> --overwrite-files` o copia manual. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | Se infringió `structure.requiredFiles`, `requiredDirs` o `forbiddenPaths` de la plantilla/receta. | `false` | Cree/elimine `<path>` según el contrato de estructura de la plantilla/receta. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | `.cursor` existe sin `.agents`, o `.agents` no es un directorio real dentro de la raíz. | `false` | Cree el directorio `.agents/` y vuelva a enlazar `.cursor -> .agents`. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` falta, no es un enlace simbólico, destino `!== ".agents"` o se resuelve fuera de `realRoot`. | `true` | Ejecute `zealakit check --fix` o `ln -sfn .agents .cursor`. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | Falta `AGENTS.md` o `CLAUDE.md` cuando la plantilla/recetas esperan documentación de agente. | `false` | Restaure `AGENTS.md` / `CLAUDE.md` desde la plantilla. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | Faltan líneas no vacías de `<recipe>/scaffold/agent-entry.md` en `AGENTS.md` / `CLAUDE.md`. | `true` | Ejecute `zealakit check --fix` para insertar la entrada faltante en `<doc>`. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | Falta `.agents/skills/<name>/SKILL.md` de la plantilla/receta en `.agents/skills/` del proyecto. | `true` | Ejecute `zealakit check --fix` para restaurar la skill `<name>`. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | Se aplicó `docs`/`docs-go`/`docs-python`, pero falta o es inválido `.agents/skills/repo-docs/profile.json` o `scripts/check-docs.mjs`. | `true` | Ejecute `zealakit check --fix` para restaurar `scripts/check-docs.mjs` / `profile.json`. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | Falta el manifiesto del ecosistema (`package.json`, `go.mod` o `pyproject.toml`). | `false` | Restaure el manifiesto faltante `<path>`. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Falta una dependencia declarada por una receta aplicada en `package.json` / `go.mod` / `pyproject.toml`. | `false` | Añada `<pkg>` (`<range>`) a `<manifestPath>` o ejecute `zealakit add`. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Falta un script declarado por una receta aplicada en `package.json`. | `false` | Añada el script `<name>` a `package.json`. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | Falta `node_modules` / `go.sum` / `.venv` (mediante `adapter.dependencyStatus`). | `false` | Ejecute `<pm> install` / `go mod tidy` / `uv sync`. |
| `ENV_FILE_MISSING` | `env` | `warn` | Existe `.env.example`, pero no `.env`. | `false` | Ejecute `cp .env.example .env` y complete los secretos. |
| `ENV_KEY_MISSING` | `env` | `warn` | Falta una clave declarada en `.env.example` (o `structure.requiredEnvKeys`) en `.env` (o `.env.example`). | `false` | Añada `<KEY>=` a `.env` (nunca haga commit de secretos reales). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **solo** ejecuta correcciones donde `autoFixable === true`:

1. `AGENT_CURSOR_SYMLINK_INVALID`: Llama a `ensureCursorAgentsSymlink(root)` (verifica primero que `.agents` sea un directorio real dentro de la raíz; informa la sugerencia del Modo de Desarrollador de Windows en `EPERM`/`EACCES`).
2. `AGENT_ENTRY_MISSING`: Llama a `insertAgentEntry()` (usando un callback replacer + normalización CRLF) para añadir las líneas faltantes de `scaffold/agent-entry.md` a `AGENTS.md` / `CLAUDE.md` existentes.
3. `AGENT_SKILL_MISSING`: Copia los directorios `.agents/skills/<name>/` faltantes desde las fuentes de plantillas/recetas del kit usando comprobaciones de seguridad `assertStagingRealPath` antes de escribir.
4. `AGENT_DOCS_PROFILE_INVALID`: Copia el `scripts/check-docs.mjs` faltante mediante `copyDocsChecker(root)` (nunca sobrescribe un `profile.json` personalizado por el usuario).

**Guardia de seguridad:** Si el destino está dentro de un árbol de trabajo git sucio (`git status --porcelain` no vacío), `--fix` rechaza las modificaciones a menos que se pase `--force`. Después de aplicar las correcciones, `checkProject` se vuelve a ejecutar para que `summary` y `ok` reflejen el estado posterior a la corrección.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Comando (`apps/cli/src/check.ts` `[NEW]`):** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Admite proyectos individuales (`zealakit.json` v1) y espacios de trabajo stack (`zealakit.json` v2): comprueba todos los miembros en `stack` (devolviendo `stack: Record<string, ProjectCheckReport>`) o filtra por `--app <name>`.
  - **Códigos de salida:** `0` si `ok === true` (si `isZealakitProject === false`, `check` emite `MANIFEST_MISSING` con `severity: "error"`, por lo que `ok === false` y el código de salida es `3`); `3` cuando `summary.errors > 0` o (`strict && summary.warnings > 0`); `2` en flags inválidos o `--app` desconocido; `1` en errores internos.
- **Relación con `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` comprueba los **toolchains de ejecución locales** (`node`, `go`, `python`) **además** de llamar al `checkProject` / comprobación de stack mejorado cuando está dentro de un proyecto Zealakit (si está fuera de un proyecto Zealakit, `doctor` NO falla por `MANIFEST_MISSING`, preservando el uso de `doctor` para comprobaciones en estaciones de trabajo nuevas).
  - Corregir la comparación de versiones de Node en `doctor.ts:55-64` para analizar `major.minor.patch` completo frente a `engines.node` (`>=22.12.0`).
  - Actualizar `schema/doctor.schema.json` para incluir `python`, `stack` y `diagnostics: StructureDiagnostic[]` opcional dentro de `project`.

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

Actualmente `.agents/skills/zealakit/SKILL.md` documenta el **mantenimiento del propio repositorio de Zealakit**. Para distribuir una skill limpia orientada al consumidor sin colisiones:

1. Renombrar `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` y actualizar las referencias en [AGENTS.md](../../../AGENTS.md#L8-L9) y `.agents/rules/zealakit.mdc`.
2. Crear la skill de consumidor en `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`:
   - Añadir `"skills"` a `"files"` en el [package.json](../../../package.json#L10-L33) raíz.
   - Establecer `"userSkills": "skills"` en [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15).
   - Añadir `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`), que copia `skills/zealakit/` en `<dir>/.agents/skills/zealakit/` y asegura el enlace simbólico `.cursor -> .agents` de forma segura.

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

| Herramienta | Escritura | Argumentos clave | Comportamiento y endurecimiento |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | Parámetro `discovery` eliminado; claves desconocidas descartadas. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | Claves desconocidas descartadas antes de `getRecipes`. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **Ahora llama a `resolveInsideRoot(root, config.projectName)`** antes de `zealakit.scaffold.plan` para que `../../etc` no pueda sondear `destinationExists`. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | Requiere `confirm === true` y `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Por defecto `dryRun: true`; confinado mediante `resolveInsideRoot`. |
| `check` `[NEW]` | `true` (cuando `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | Por defecto `strict: false, fix: false`; confinado mediante `resolveInsideRoot`; ejecuta `zealakit.project.check`. |
| `doctor` | `false` | `projectDir?` | Confinado mediante `resolveInsideRoot`. |
| `outdated` | `false` | `projectDir?` | Confinado mediante `resolveInsideRoot`. |

Correcciones adicionales del servidor MCP en [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts):

1. Corregir la comprobación de prefijo de `resolveInsideRoot` (`L70`, `L79`): reemplazar `rel.startsWith("..")` por `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(para que`..foo` tenga éxito).
2. Manejar la falta del directorio `root` en `resolveInsideRoot` (`L75-77`) con un `ToolError` en lugar de `ENOENT` sin procesar.
3. Descartar propiedades desconocidas en `validateInputSchema` (`L270-301`) devolviendo un nuevo objeto que contenga solo las claves de `schema.properties`, eliminando las conversiones `args as never` (`L111`, `L126`).
4. Validar `message.jsonrpc === "2.0"` y el tipo de `id` (`string | number | null`) en `handleMessage` (`L327-337`).
5. Capturar rechazos dentro de la cadena de promesas `queue` (`L404-414`) y adjuntar `options.input.on("error", ...)` para que un `EPIPE` no bloquee el flujo permanentemente.
6. Mantener un contador incremental `bufferBytes` en lugar de llamar a `Buffer.byteLength(buffer, "utf8")` en cada fragmento (`L423`, `L440`).
7. Omitir la ruta sin procesar del sistema de archivos del host de `root` en `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

Crear `apps/cli/src/json-output.ts` `[NEW]`:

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

Reglas aplicadas en `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate` y `preset list`:

- Cuando se pasa `--json`, **cero** errores o advertencias en texto plano van a `stderr`; todos los fallos llaman a `emitJsonError(code, messages)` en `stdout` con el `ExitCode` correspondiente (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- Corregir [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493): comprobar los conflictos de `--stack` _antes_ de `applyPreset`, pasar las `options` resueltas (incluyendo `pm`, `install`, `git` y `yes: json ? true : options.yes`) a `runStackCreate`, y corregir [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) para que `ExitCode.INTERNAL` emita `"internal"` en lugar de `"validation"`.
- Alinear los sobres de error de `recipe validate --json` y `preset list --json` a `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Adaptadores y detectores de toolchain por registro (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - Mover `adapters: Map<EcosystemId, ManifestAdapter>` y `detectors: Map<EcosystemId, ToolchainDetector>` a `Registry`.
   - `clearRegistry()` limpia `templateMap`, `recipeMap`, `adapterMap` y `detectorMap`.
   - Actualizar el JSDoc de `ZealakitOptions.ecosystems` en [client.ts](../../../packages/core/src/client.ts#L41-L45) para documentar el aislamiento por instancia mediante `AsyncLocalStorage`.
2. **Valores predeterminados con alcance de ecosistema (`packages/core/src/registry/catalog.ts:112-118`):**
   - Cambiar la firma a `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` y filtrar `recipe.ecosystem === ecosystem` cuando se proporciona `ecosystem` (o derivar de `template.ecosystem` en `plan.ts:88`).
3. **Protección de plantilla desconocida y consistencia de retorno:**
   - En [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) y [validation/index.ts](../../../packages/core/src/validation/index.ts#L44), retornar anticipadamente con errores de validación si `getTemplate(config.templateId)` es `undefined` antes de llamar a `getManifestAdapterForConfig` o `validateProjectName`.
   - En [client.ts](../../../packages/core/src/client.ts#L226), devolver `recipeIds: [...plan.config.recipeIds]` (coincidiendo con `DiscoveryApi` y reflejando los valores predeterminados/dependencias resueltas).
   - Eliminar `ScaffoldConfig.targetDir` sin usar (`types.ts:175`) y el Map `requiredBy` sin usar (`resolve-recipes.ts:41,59-61`).
   - Resolver de forma perezosa `getPackageRoot()` y `getKitVersion()` en `packages/core/src/scaffold/paths.ts` con `try/catch` alrededor de `JSON.parse` para que archivos `package.json` ancestros malformados nunca provoquen un fallo al importar el módulo.
4. **Transformaciones, documentación de agente, commit y seguridad de archivos:**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)): emitir `"null"` para elementos de array `undefined`, omitir entradas de objeto cuyo valor sea `undefined` y validar que la raíz sea un objeto plano en `transform.json`. Soportar `\r?\n` en `transformSource` y rechazar `marker: ""` vacío.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): usar reemplazadores callback `(_, m) => \`\${m}\${block}\``(evitando corrupción de`$&`/`$1`) y comparadores de encabezados `\r?\n` para que los archivos CRLF nunca omitan entradas silenciosamente.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) y `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)): sondear mediante `lstatSync` capturando `ENOENT` / `ENOTDIR` en lugar de `existsSync` (manejando limpiamente enlaces simbólicos colgantes y destinos de archivo regular).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) y [add.ts](../../../packages/core/src/project/add.ts#L393): comparar `fs.realpathSync(root)` en lugar de `root` léxico (corrige `/var` → `/private/var` en macOS).
   - Reconciliar las reglas de `_gitignore` (raíz + anidado) y `vendor` / `TEMPLATE_SKIP_NAMES` en un único helper compartido usado por `inventory.ts`, `copy.ts` y `check.ts`.
   - En `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)), llamar a `assertStagingSymlinksSafe(targetDir)` después de **cada** `copyRecipe`; comprobar `assertStagingRealPath` en el destino en `copyDocsChecker`.
   - Envolver la reversión de `applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) y la limpieza de `stack.ts:299` en `try/catch`; endurecer `readStackManifest` (`stack.ts:322-339`) para elementos no-array/primitivos; reemplazar búsquedas por corchetes en objetos planos con `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - Almacenar en caché `checkRecipeCompatibility` por llamada a `getInfo()` (`info/queries.ts`) y reutilizar `buildScaffoldPlan` una sola vez en `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Exportar estas primitivas compartidas desde [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) y eliminar los duplicados 3×/6× en `ecosystem-node`, `ecosystem-go` y `ecosystem-python`:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - Llama a `resolveStagingPath(targetDir, relativePath)`, verifica `assertStagingRealPath` en el ancestro existente más profundo **antes** de `fs.mkdirSync(dir, { recursive: true })`, verifica `assertStagingRealPath(targetDir, dir)` y comprueba `lstatSync(file)` (si existe, no debe ser un enlace simbólico y `assertStagingRealPath(targetDir, file)` debe pasar) **antes** de `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - Implementación única que reemplaza `appendEnvExample` (`ecosystem-node`) y ambas copias de `appendEnvSection` (`ecosystem-go`, `ecosystem-python`), utilizando la seguridad de `writeStagedFile`.
3. **`runProcess` y `resolveExecutable(name)` y `ToolchainStatus`:**
   - Migrar `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (eliminando comillas de PATH en Windows, priorizando `.cmd`/`.exe`/`.bat` vía `PATHEXT` sobre scripts POSIX sin extensión) y `defaultRunCommand` → `runProcess` (manejando `.cmd`/`.bat` en Windows de forma segura, limitando los búferes stdout/stderr y resolviendo inmediatamente al expirar el tiempo incluso si los procesos hijos mantienen las tuberías abiertas).
   - Exportar `registerToolchainDetector(ecosystem, detector)` para que `doctor` consulte los detectores registrados sin importar paquetes de ecosistemas directamente.
   - Aplicar una comprobación de lista blanca en tiempo de ejecución sobre `PackageManager` (`npm | pnpm | yarn | bun`) dentro de `ecosystem-node/src/manifest/adapter.ts` antes de generar el proceso.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - Reemplazar el frágil escaneo línea por línea en `packages/ecosystem-python/src/toml.ts` por un analizador TOML real (`smol-toml` o `@iarna/toml` en las dependencias del espacio de trabajo core/python) para lecturas precisas + un actualizador quirúrgico de arrays que preserva comentarios (elimina comentarios `#` antes de extraer cadenas, maneja el cierre en línea `]` en la línea del último elemento, admite `[project] # comment` y cadenas con comillas simples, y preserva CRLF).
  - Corregir `recipeRequirements` en `packages/ecosystem-python/src/manifest/adapter.ts:58-72` para normalizar nombres PEP 508 + extras ordenados (`psycopg[binary]` frente a `psycopg[pool]`, insensible a mayúsculas/minúsculas) para detección de conflictos y deduplicación.
  - Actualizar `packages/ecosystem-python/src/detect.ts` a un `ToolchainDetector` DI asíncrono que devuelva `ToolchainStatus` + `issues[]` con tiempo de espera y soporte para shims de Windows.
  - Rechazar nombres de paquetes reservados de Python y nombres de dispositivos reservados de Windows (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) en `validateProjectName` de los 3 ecosistemas.
- **Go (`packages/ecosystem-go/`):**
  - Implementar `goManifestAdapter.planMerges(config)` leyendo `recipe.manifest.goModules` con detección de conflictos entre recetas.
  - Actualizar `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) para validar los `goModules` requeridos en `go.mod` y la documentación de agente (`AGENTS.md` / `CLAUDE.md`).
  - Corregir `version.ts:7-31`: anclar `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) y permitir pre-lanzamientos en `extractGoVersionLabel` (`go1.24rc1`).
  - Corregir `modulePathForProject` (`manifest/adapter.ts:24-26`) para comprobar `.` en el **primer** segmento de ruta (`firstSegment.includes(".")`) en lugar de en cualquier parte de `projectName`.
  - Corregir `mergeGoSum` (`registry/recipes/shared.ts:45-48`) para llamar a `assertStagingRealPath` _antes_ de `fs.readFileSync`.
  - Añadir el servicio `redis` y soporte de `REDIS_URL` a `docker-go.ts`.
- **Node (`packages/ecosystem-node/`):**
  - Envolver la lectura/análisis/escritura de `package.json` en `postGenerate` en `try/catch` (devolviendo `{ status: "failed", message }` según el contrato de `ManifestAdapter`) y anclar la expresión regular semver (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - Añadir comprobación de conflicto cruzado entre `dependencies` y `devDependencies` en `planPackageMerges` (`package-plan.ts:34-75`).
  - Validar las salidas de `JSON.parse` con `isJsonObject` en `oxc.ts`, `biome.ts` y `define.ts`, y usar reemplazadores callback en las transformaciones de `define.ts`.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **Puerta de confianza de recetas externas (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - Separar el análisis (`parseExternalSpec` + comprobación de acierto en caché) de la obtención por red/extracción tar (`resolveExternalRecipe`).
   - Solo cuando existan especificaciones `github:` sin caché: exigir `--trust-external` en ejecuciones no interactivas/`--json`, o preguntar interactivamente con `initialValue: false` **tanto** en `create.ts` como en `add.ts` **antes** de llamar a `fetch` o `tar`.
   - Añadir la bandera `--trust-external` a `zealakit outdated` y `zealakit check` (nunca obtener especificaciones `github:` sin caché implícitamente).
   - En `external.ts`: rechazar `.` y `..` en `GITHUB_NAME`; transmitir `response.body` con un contador de bytes estricto que aborte en `maxArchiveBytes` (previniendo DoS OOM fragmentado); rechazar entradas tar `p`, `b`, `c`, `s` y saltos de línea en `tar -tzf`; pasar `--no-same-permissions --no-same-owner` a `tar -xzf`; reconocer rutas de Windows en `isExternalRecipeSpec`.
   - En `apps/cli/src/external.ts`: no insertar recetas en conflicto en la lista devuelta (`L53`), y rechazar IDs de recetas externas duplicados.
   - En `packages/core/src/recipes/data.ts`: añadir bloqueo de URL/VCS/`file://` PEP 508 para recetas externas de Python y bloqueo de inyección de directivas/replace en `go.mod` para recetas externas de Go.
2. **Guardia de `install` en configuración de proyecto y correcciones de presets (`apps/cli/src/presets.ts`, `create.ts`):**
   - Ignorar `install: true` y `git: true` del archivo local del proyecto `./zealakit.config.json` (`defaults` o presets del proyecto) durante la ejecución no interactiva a menos que se pase explícitamente `--install` / `--git` en el CLI.
   - En `readConfigFile` (`presets.ts:51-58`), separar los errores de `fs.readFileSync` (`EPERM`/`EACCES`) de los errores de `JSON.parse` y rechazar raíces JSON que no sean objetos planos.
   - Soportar `defaults.packageManager` junto con `defaults.pm`; eliminar el antiguo `presets.json` en `removePreset` solo _después_ de que `writeUserPresets` tenga éxito.
3. **Servidor e interfaz del Monitor (`monitor/server.ts`, `monitor/index.html`):**
   - Requerir `isAllowedMutationRequest(req)` en `POST /api/refresh` (protección CSRF) y endurecer la comprobación de `content-type` (`=== "application/json"` o `application/json; charset=utf-8`).
   - Validar los nombres de paquetes en `GET /api/versions?name=` (expresión regular de nombres npm, rechazar `..` / path traversal) y limitar el tamaño de `registryCache` (LRU / máx. 500 entradas).
   - Calcular `latestPatch` / `latestMinor` por clave `(package, declaredVersion)` en lugar de almacenar en caché la línea base del primer manifiesto para todos los manifiestos.
   - Hacer copia de seguridad y revertir los archivos `.ts` de recetas si fallan las actualizaciones masivas, no establecer `lockfileSynced: true` para ediciones `.ts` de recetas, añadir un bloqueo mutex de mutación en memoria y devolver HTTP `400` / `413` para errores de validación/tamaño de cuerpo en lugar de `500`.
   - Añadir `AbortSignal.timeout(10_000)` + límite de concurrencia (8) a las peticiones npm; añadir SRI `integrity` + `Content-Security-Policy` para Pico CSS; corregir enlaces con ámbito de `npmjs.com` (`@scope/pkg`); actualizar los prompts de IA obsoletos de `Biome` a `Oxlint + Oxfmt` + paquetes del ecosistema Python.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Elemento | Archivo | Corrección exacta |
| :-- | :-- | :-- |
| Alineación de versión | `package.json:3`, `CHANGELOG.md` | Subir `version` a `1.0.0-beta.6`, añadir notas de lanzamiento de `1.0.0-beta.5` / `1.0.0-beta.6`, reemplazar el obsoleto `pnpm fmt` por `pnpm format`. |
| Error de `types` en raíz | `package.json:118` | Eliminar `"types": "./dist/types/apps/api/src/index.d.ts"` del nivel superior (`types` permanece bajo `exports["./api"].types`). |
| Hinchazón de tarball | `package.json:10-33`, `.npmignore` | Añadir `"skills"` y `"!dist/**/*.map"` a `files` (ahorra ~1.72 MB); sincronizar las exclusiones de `.npmignore` con `package.json`. |
| Dotfiles `.gitignore` | `.gitignore:18` | Cambiar `/templates/*/_gitignore` → `/templates/**/_gitignore` para que un `pnpm pack` interrumpido nunca deje archivos sucios en directorios de plantillas de 2 niveles. |
| Guardia smoke de paquete | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | Reemplazar la comprobación obsoleta `^src\/` por `^(apps\|packages\|scripts\|tests\|monitor)\/`; soportar comillas simples e importaciones `export ... from` en `check-exports.ts`. |
| Consistencia de dist-tag | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | Compartir la expresión regular exacta de pre-lanzamiento `/-(alpha\|beta\|rc\|next)\./i` con respaldo en `"next"`. |
| Fijación de Dockerfile | `recipes/python/docker-python/overlays/*/Dockerfile:3` | Fijar `ghcr.io/astral-sh/uv:<version>` en lugar de `:latest`; alinear los Dockerfile de Node donde Nuxt requiere `22.22+`. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** Definido en §3.5.
- **`schema/discovery-response.schema.json`:** Eliminar.
- **`schema/info.schema.json`:** Actualizar a `INFO_SCHEMA_VERSION = 5` (eliminar `projectTypes` y `capabilities`).
- **`schema/outdated.schema.json`:** Expandir el enum `entries[].field` a `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json`:** Añadir el esquema de manifiesto `"python"` junto a `"npm"` y `"go"`.
- **`schema/doctor.schema.json`:** Añadir `"python"` (`PythonEnvironmentReport`), `"stack"` y `project.diagnostics` (`StructureDiagnostic[]`) opcionales.
- **`schema/create-result.schema.json`:** Permitir que `postGenerate.packageManager` refleje Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - Añadir `permissions: { contents: read }` en el nivel superior.
  - Fijar todas las GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) a commit SHAs inmutables.
  - Añadir la configuración de Python + `uv` y ejecutar `pnpm test:python` junto con `pnpm test:go`.
  - Eliminar las ejecuciones duplicadas de pruebas `quick` vs `test`; considerar añadir el disparador `pull_request` en `main` (junto con `workflow_dispatch`) si se desean comprobaciones automáticas de PR.
- **`.github/workflows/publish.yml`:**
  - Añadir `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go` y `pnpm test:python` antes de publicar; eliminar 3 ejecuciones redundantes de `pnpm build`; fijar los SHAs de las acciones.
- **Arnés de pruebas y cobertura de Python:**
  - Aislar `HOME` y `XDG_CONFIG_HOME` en las pruebas unitarias del CLI (y pasar `--config` / entorno temporal explícito en `contract-cli.test.ts` para que las instantáneas de `preset --help` nunca dependan del `XDG_CONFIG_HOME` del host).
  - Añadir plantillas/recetas de Python (`fastapi-api`, `python-worker`) a `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (incluyendo `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs` y `tests/fixtures/projects/`.
  - Añadir nuevos archivos de prueba `[NEW]`: `tests/unit/project-check.test.ts` (motor de estructura + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (verifica cero llamadas de red/tar antes de la confirmación), `tests/unit/python-toml.test.ts` (`]` multilínea, comentarios `#`, extras, CRLF) y `tests/unit/registry-isolation.test.ts`.
- **Lista de verificación de sincronización de documentación:** Actualizar `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc` y `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Eliminar:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 archivos de constantes de Discovery, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` y 16 pruebas unitarias de Discovery.
- **Editar:** Quitar `discovery` de core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), los 46 archivos de registro de ecosistemas, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json` y los 15 archivos de prueba parciales + instantáneas de ayuda.
- **Correcciones P0 de seguridad y pérdida de datos:**
  - Puerta de confianza para recetas externas antes de red/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - Guardia de `install` en `./zealakit.config.json` no confiable (`presets.ts`, `create.ts`) + separación de errores `EPERM`.
  - Contención de ruta de `plan` en MCP + corrección de `..foo` + eliminación de entradas + recuperación de `queue` (`apps/mcp/src/server.ts`).
  - Corrección del analizador/editor TOML de Python (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - `package.json` raíz (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Puerta de verificación:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (los 10 tsconfigs)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (con `HOME`/`XDG_CONFIG_HOME` aislados)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Añadir / Actualizar:**
  - Implementar `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]` y actualizar `apps/cli/src/doctor.ts` (incluyendo la corrección minor/patch semver de Node).
  - Mover `adapters` y `detectors` a `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) y filtrar `withDefaultRecipes` por `ecosystem`.
  - Extraer los helpers compartidos de `@zealakit/core/ecosystem` (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) y eliminar las importaciones directas del CLI desde los paquetes de ecosistemas.
  - Implementar `goManifestAdapter.planMerges()`, correcciones de versión de pre-lanzamiento de Go, Redis en `docker-go.ts`, manejo de errores `postGenerate` de Node, corrección de `undefined` en `stringifyJsonDocument`, corrección de CRLF/`$` en `insertAgentEntry`, corrección de enlaces simbólicos colgantes en `commit.ts`, caché de compatibilidad en `getInfo()` y sincronizar `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - Añadir paridad de Python en `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts` y `tests/unit/project-check.test.ts` `[NEW]`.
- **Puerta de verificación:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Añadir / Actualizar:**
  - Renombrar `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - Redactar `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]` y `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`); añadir herramienta MCP `check` `[NEW]`.
  - Estandarizar la salida CLI `--json` mediante `apps/cli/src/json-output.ts` `[NEW]` y corregir `create --stack --json`.
  - Endurecer `monitor/server.ts` + `monitor/index.html` (CSRF en `/api/refresh`, validación de `/api/versions` + caché acotada, destinos por manifiesto, reversión de `.ts` de recetas, bloqueo de concurrencia, SRI/CSP, prompts de Oxlint/Python).
  - Actualizar `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, fijación de Dockerfile de Python y sincronización completa de documentación (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **Puerta de verificación (Suite de lanzamiento completa):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
