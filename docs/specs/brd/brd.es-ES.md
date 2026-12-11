# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**Estado del documento:** Implementado / Histórico (`1.0.0-beta.6` en `feat/ai-agent-compliance-pivot`)  
**Repositorio:** `zealakit` (workspace raíz)  
**Commit base:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Hitos objetivo:** `1.0.0-beta.6` (cambio de enfoque + motor de cumplimiento + endurecimiento P0/P1) → `1.0.0` (contrato estable)  
**Fecha:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit opera actualmente como un generador de proyectos multi-ecosistema (Node/TypeScript, Go, Python) basado en recipes, compuesto por cuatro paquetes (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), cuatro superficies (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 plantillas base y 43 recipes componibles.

Aproximadamente 5.300 líneas de código repartidas entre `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` y 18 módulos de constantes exclusivos de discovery implementan **Project Discovery** — un cuestionario determinista, un motor de puntuación ponderada de plantillas/recipes y un almacén local de retroalimentación de sesión creado originalmente para ayudar a usuarios no técnicos a elegir un stack.

### 1.2 Why Pivot Now

1. **Coincidencia de intenciones redundante:** Los agentes de programación con IA (Claude Code, Cursor, Codex, OpenCode) ya infieren las elecciones de stack directamente a partir del contexto del repositorio y de los requisitos en lenguaje natural. Mantener árboles de cuestionarios paralelos, pesos de puntuación y metadatos de perfiles dentro de Zealakit duplica el razonamiento que los agentes realizan de forma nativa, al tiempo que crea una gran superficie (`profiles`, `discovery`, herramienta MCP `recommend`, 16 suites de pruebas unitarias) que ralentiza la incorporación de nuevas plantillas y ecosistemas (nótese que las plantillas de Python actualmente establecen `discoverable: false` y carecen de cobertura de Discovery).
2. **Lo que realmente falta a los agentes y equipos:** Los agentes necesitan **ejecución determinista y estructura verificable**, no un asistente de recomendaciones:
   - Inspección estructurada del catálogo (`info --json`, `list_templates`, `list_recipes`).
   - Vistas previas obligatorias en modo dry-run (`plan --json`, `add --dry-run --json`) antes de escribir en disco.
   - Un **verificador de estructura y cumplimiento** explícito y fail-closed (`zealakit check` `[NEW]` + `zealakit doctor` mejorado) que devuelva diagnósticos legibles por máquina (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) para que los agentes puedan verificar y autocorregir los proyectos generados en un bucle determinista (siguiendo la disciplina de flujo de trabajo de agentes de `archify`: ejecución guiada por skill, contratos JSON estructurados, planificación antes de escribir y verificación estructural automatizada).
   - Un **Zealakit Agent Skill (`SKILL.md`)** de primera clase para consumidores que enseñe a los agentes el flujo exacto inspect → plan → gate → verify → remediate → stop.
3. **Deuda de endurecimiento antes de `1.0.0`:** Una auditoría completa del código base sacó a la luz brechas P0/P1 en el control de confianza de recipes externos (ejecución de red/tar antes de la confirmación del usuario), contención de rutas de `plan` en MCP, escalado de `install: true` en `zealakit.config.json`, aislamiento del adaptador de registro entre instancias de `createZealakit()`, corrupción de arrays/comentarios en TOML de Python, brechas de seguridad/rollback en `monitor/server.ts` y paridad de CI/esquemas en Python.

### 1.3 Strategic Direction

Reposicionar Zealakit como una **AI-Agent-First Project Scaffolder & Structure Compliance Tool** que:

1. **Retira `discovery` por completo**, reduciendo la complejidad de `@zealakit/core` y del CLI y desbloqueando una paridad más rápida entre ecosistemas (Node, Go, Python).
2. **Eleva el cumplimiento estructural a capacidad central del producto** mediante `zealakit check` `[NEW]`, `zealakit doctor` mejorado y `check` en MCP `[NEW]`.
3. **Distribuye un Agent Skill de primera clase para consumidores** (`skills/zealakit/SKILL.md` `[NEW]`) junto con herramientas MCP endurecidas y contratos `--json` estandarizados.
4. **Preserva el 100% de la ergonomía manual del CLI para humanos** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), las 14 `templates/`, los 43 `recipes/` y todo el scaffolding de agentes en los proyectos generados (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Contexto:** Invocado dentro de un directorio vacío o de un proyecto Zealakit existente mediante `zealakit mcp` o shell CLI (`--json`), guiado por `skills/zealakit/SKILL.md` `[NEW]`.
- **Recorrido:**
  1. **Inspect:** Lee `zealakit.json` (si modifica un proyecto existente) o consulta `list_templates` / `list_recipes` (MCP) o `zealakit info --json` (CLI) para identificar IDs de plantilla válidos, IDs de recipe, incompatibilidades y cadenas `dependsOn`.
  2. **Plan (dry-run obligatorio):** Ejecuta `plan` (MCP) o `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` e inspecciona `blockers`, `warnings`, `files`, `packageChanges` y `changes` (diffs de `conflict`).
  3. **Gate & Execute:** Procede a `create` (con `confirm: true`) o `add` (con `dryRun: false`) solo cuando `blockers` está vacío y la intención del usuario está confirmada. Nunca pasa `--trust-external` ni `--overwrite-files` sin aprobación explícita del usuario.
  4. **Verify:** Ejecuta `check` (MCP) o `zealakit check --json` (además de `outdated --json` en proyectos existentes) para verificar la disposición de archivos, documentos de agente, enlace simbólico `.cursor`, archivos de recipe, alineación del manifiesto y claves `.env`.
  5. **Targeted Remediate:** Ejecuta `zealakit check --fix --json` (o `check` en MCP con `fix: true`) para los elementos con `autoFixable: true`, o aplica ediciones de `fixHint` en `path`, y luego vuelve a ejecutar `check --json`.
  6. **Stop:** Se detiene tras un máximo de 2 bucles de remediación, ante `blockers` sin resolver, ante un árbol git sucio que bloquee `add`, o ante conflictos en archivos editados por el usuario que requieran decisión humana.

### 2.2 Persona 2 — Human Developer

- **Contexto:** Ejecuta `zealakit` de forma interactiva en una terminal o mediante flags/scripts de shell.
- **Recorrido:**
  1. Ejecuta `zealakit create my-app` y pasa directamente a la selección de plantilla/recipe con `@clack/prompts` (sin selector de modo Discovery).
  2. O ejecuta flujos deterministas basados en flags: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api`, o recipes externos (`-w ./local-recipe` / `-w github:org/repo`).
  3. Mantiene los proyectos a lo largo del tiempo con `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` y `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Contexto:** Estandariza la arquitectura de workspaces multi-repo o multi-app, los skills de agentes de IA y la actualización de dependencias en todo un equipo.
- **Recorrido:**
  1. Añade `zealakit check --strict --json` en pipelines de CI/PR para que cualquier desviación en `AGENTS.md`, `.agents/skills/*`, enlaces simbólicos `.cursor`, archivos obligatorios de recipe, scripts o claves `.env.example` haga fallar la compilación con diagnósticos accionables.
  2. Crea presets compartidos de empresa (`./zealakit.config.json`) y recipes externos declarativos (`recipe.json` validado mediante `zealakit recipe validate`).
  3. Mantiene las dependencias internas del kit usando `pnpm monitor` (`monitor/server.ts`) y consume `zealakit/api` en portales internos de desarrolladores o scripts de automatización.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **Mantener 100%** | Las 14 plantillas (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) y los 43 recipes (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **Mantener y endurecer** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, enlace simbólico `.cursor -> .agents`, inyección de `scaffold/agent-entry.md`, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **Mantener y actualizar** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **Mantener y equiparar** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **Mantener** | `create` (interactivo, flags, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **Añadir (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, herramienta MCP `check`, diagnósticos estructurados `zealakit.project.check()`, `doctor` mejorado. |
| **Consumer Agent Skill** | **Añadir (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, renombre del skill de mantenedor `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **Actualizar** | Puertas de confianza para recipes externos, validación de archivos/caché/Python/Go, confinamiento de rutas y limpieza de esquemas en MCP, guardia `install` en configuración, adaptadores de registro con ámbito, parser/editor TOML de Python, seguridad y rollback de `monitor/`, paridad de CI/esquemas en Python. |

### 3.2 Out-of-Scope / Non-Goals

- **Cuestionarios de intención o motores de puntuación de stack:** Zealakit no hace preguntas no técnicas de producto ni clasifica stacks mediante heurísticas ponderadas.
- **Generación de código de lógica de negocio de aplicación a nivel AST:** Los recipes aplican overlays, fusiones de manifiestos y transformaciones deterministas de archivos; Zealakit no genera modelos de dominio, rutas ni controladores CRUD a partir de esquemas.
- **Telemetría remota o analítica en la nube:** No se envían datos de uso, métricas de retroalimentación ni contenidos de proyectos por la red.
- **Linting arbitrario de repositorios que no son de Zealakit:** `zealakit check` valida repositorios gobernados por `zealakit.json` (v1) o `zealakit-stack.json` (v2); para directorios sin manifiesto, informa limpiamente `isZealakitProject: false` (mientras que `zealakit doctor` sigue informando del estado local de los runtimes Node/Go/Python).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | Los agentes de IA seleccionan plantillas/recipes directamente; elimina ~5,3k LOC y acoplamiento de perfiles al inicio. | `zealakit info --json` / `zealakit/api` `metadata.*` + razonamiento del agente guiado por `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 archivos de constantes en `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Solo consumidos por el cuestionario de Discovery, puntuación y filtros de Discovery en `info`. | Constantes conservadas: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` en `create`/`info`, `zealakit discovery` | `create` interactivo pasa directo a los prompts manuales de plantilla/recipe; ya no se necesita almacén de feedback CLI. | `zealakit create` (interactivo/flags) y `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | Sin `profiles/`, `capabilities` y `projectTypes` no tienen fuente de verdad; sube `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | Elimina la API de recomendación redundante con/sin estado; conserva `ScaffoldValidationError` y `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 archivos de test | Artefactos de contrato muertos una vez que se elimina Discovery. | `schema/check.schema.json` `[NEW]` y `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md` actualizados. |

> **Nota explícita de preservación:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, el descubrimiento de manifiestos de `monitor/` (`discoverManifests`) y las sugerencias de UI de prompts manuales (`hint: "Recommended"` en `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) **no** forman parte de Project Discovery y permanecen intactos.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — `create` manual directo y basado en flags:**
  - `zealakit create` en modo interactivo pasa directamente a la selección manual de plantilla/recipe con `@clack/prompts` sin selector de modo Discovery.
  - El modo no interactivo admite `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json` y `-y/--yes`.
  - _Criterios de aceptación:_ Ejecutar `zealakit create --discover` finaliza con `ExitCode.USAGE` (`2`) apuntando a `zealakit create`; pasan todas las pruebas unitarias, de scaffold y de contrato `create --json` sin discovery.

- **FR-02 (`P0`) — `add` incremental y scaffolding `stack` multi-app:**
  - `zealakit add <recipes...>` calcula diferencias contra una línea base limpia + etapa destino, preserva por defecto los archivos editados por el usuario (emitiendo diffs unificados), admite `--overwrite-files` (con copias de seguridad), `--dry-run`, `--json`, `--force` (árbol git sucio) y `--app <name>` para workspaces stack.
  - `zealakit create <name> --stack <spec>` genera workspaces multi-app con `zealakit.json` raíz (`schemaVersion: 2`).
  - _Criterios de aceptación:_ `create --stack ... --json` hereda los valores predeterminados de configuración resueltos y `yes: true`, escribiendo JSON válido según `schema/stack-result.schema.json`; `applyAddPlan` envuelve las restauraciones de rollback en `try/catch` para que los fallos parciales de restauración nunca oculten los errores originales.

- **FR-03 (`P1`) — Flujos de `preset` por capas y `recipe` externos:**
  - `zealakit preset list/save/remove` admite configuración por capas entre la configuración de usuario (`$XDG_CONFIG_HOME/zealakit/config.json`) y `./zealakit.config.json`.
  - `zealakit recipe init` admite `--ecosystem <node|go|python>` (rechazando valores inválidos en lugar de usar `node` por defecto silenciosamente), y `zealakit recipe validate` valida `recipe.json` según las reglas de Node, Go y Python.
  - _Criterios de aceptación:_ `readConfigFile` distingue errores de permisos del sistema de archivos (`EPERM`/`EACCES`) de JSON inválido; `removePreset` solo elimina el archivo heredado `presets.json` después de que `writeUserPresets` tenga éxito; se aceptan tanto `defaults.packageManager` como `defaults.pm`.

- **FR-04 (`P1`) — Metadatos de catálogo optimizados (`info` v5):**
  - `zealakit info` / `getInfo()` devuelve ecosistemas, ámbitos, frameworks de UI, categorías de recipe, plantillas, recipes y reglas de compatibilidad bajo `INFO_SCHEMA_VERSION = 5`, excluyendo perfiles de Discovery, `projectTypes` y `capabilities`.
  - `getInfo()` almacena en caché `checkRecipeCompatibility` por invocación en lugar de repetir 3× barridos síncronos de sistema de archivos `O(T × R)`.
  - _Criterios de aceptación:_ `zealakit info --json` se valida limpiamente contra `schema/info.schema.json` actualizado; `zealakit info --discover`, `--project-type` y `--capability` fallan limpiamente con `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Integridad del catálogo de plantillas y recipes:**
  - Las 14 plantillas (`node`, `go`, `python`), 43 recipes, `overlays/<overlayId>/`, el plegado de `srcDir` (p. ej. `app/` de Nuxt) y `scripts/sync-shared-skills.ts` (`repo-docs`) funcionan de manera idéntica tras la eliminación de Discovery.
  - _Criterios de aceptación:_ `pnpm check:skills` pasa; `inventory.ts`, `copy.ts` y las comprobaciones de estructura comparten una única regla coherente para `_gitignore` (raíz y anidado) y `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Documentos de agente y motor de transformación fiables:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) gestiona finales de línea CRLF y patrones `$` (`$&`, `$$`, `$1`) dentro de `agent-entry.md` sin corrupción ni pérdidas silenciosas.
  - `stringifyJsonDocument` emite JSON válido cuando los objetos o arrays contienen `undefined`.
  - _Criterios de aceptación:_ Las pruebas unitarias verifican la inyección CRLF en `AGENTS.md`, la preservación literal de `$&`/`$1` en `agent-entry.md` y la salida JSON válida para propiedades/elementos `undefined`.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Motor determinista de estructura y cumplimiento (`zealakit check` `[NEW]`):**
  - Proporciona el comando CLI `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) y el motor central (`packages/core/src/project/check.ts` `[NEW]`, expuesto vía `zealakit.project.check()`).
  - Evalúa el cumplimiento a partir de `zealakit.json` (v1) o `zealakit-stack.json` (v2) más los metadatos de plantilla/recipe en cinco categorías:
    1. **`manifest`:** validez de `zealakit.json` / `zealakit-stack.json`, IDs de plantilla/recipe conocidos, vigencia de versión del kit, fijación SHA de recipes externos.
    2. **`layout`:** ausencia de directorios meta filtrados del kit (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), cumplimiento del plegado `srcDir` (sin `src/` residual en `nuxt`), presencia de archivos de plantilla/recipe (normalizando `_gitignore` → `.gitignore`), ningún enlace simbólico que escape del realpath del proyecto y cualquier `StructureRuleSet` declarativo opcional declarado en la plantilla/recipe.
    3. **`agent-skills`:** validez del directorio `.agents/`, enlace simbólico relativo `.cursor` apuntando literalmente a `.agents` dentro de la raíz, presencia de `AGENTS.md`/`CLAUDE.md`, presencia del contenido de `scaffold/agent-entry.md` de cada recipe aplicado dentro de `AGENTS.md`/`CLAUDE.md`, presencia de `.agents/skills/<name>/SKILL.md` de cada plantilla/recipe, y perfil `repo-docs` + `scripts/check-docs.mjs` cuando se aplica `docs`/`docs-go`/`docs-python`.
    4. **`dependencies`:** presencia del archivo de manifiesto (`package.json`, `go.mod`, `pyproject.toml`), paquetes/módulos declarados y scripts requeridos por los recipes aplicados, y estado de instalación (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** presencia de `.env.example` (cuando los recipes emiten secciones env), comprobación de existencia de `.env` y paridad de claves entre `.env.example` y `.env`.
  - _Criterios de aceptación:_ Se ejecuta en modo solo lectura y sin conexión en < 200 ms en proyectos típicos sin preparar una copia temporal; nunca lanza excepciones ante archivos ilegibles o manifiestos mal formados; admite workspaces stack (`--app <name>` o todos los miembros).

- **FR-08 (`P0`) — Contrato JSON accionable `StructureDiagnostic` y modo `--strict`:**
  - `zealakit check --json` emite un sobre validado por esquema (`schema/check.schema.json` `[NEW]`) que contiene `summary` (`errors`, `warnings`, `info`, `autoFixable`) y `diagnostics: StructureDiagnostic[]`, donde cada elemento incluye `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` y `autoFixable`.
  - Códigos de salida: `0` cuando hay cero diagnósticos `error` (y cero diagnósticos `warn` bajo `--strict`); `3` cuando existe algún `error` (o cualquier `warn` bajo `--strict`); `2` para errores de uso; `1` para fallos internos.
  - _Criterios de aceptación:_ Validado contra `schema/check.schema.json` `[NEW]` para fixtures de Node, Go, Python y stack en `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Autoremediación estructural segura (`--fix`):**
  - `zealakit check --fix` repara estrictamente defectos estructurales con `autoFixable: true`: recrear enlaces simbólicos `.cursor -> .agents`, reinsertar secciones faltantes de `agent-entry.md` en `AGENTS.md`/`CLAUDE.md`, restaurar archivos faltantes `.agents/skills/*` desde el kit y copiar `scripts/check-docs.mjs` faltante.
  - `--fix` nunca sobrescribe código fuente del usuario, `.env` ni `package.json`/`go.mod`/`pyproject.toml`, y rechaza árboles git sucios a menos que se pase `--force`.
  - _Criterios de aceptación:_ Devuelve `appliedFixes` en la salida JSON y reevalúa los diagnósticos limpiamente tras aplicar las correcciones.

- **FR-10 (`P1`) — `zealakit doctor` mejorado:**
  - Integra la verificación completa de runtime/toolchain (corrigiendo la comprobación semver minor/patch de Node en `apps/cli/src/doctor.ts:55-64`, `detectGoEnvironment` de Go y `detectPythonEnvironment` mejorado de Python) con el nuevo informe de cumplimiento estructural (diagnósticos `project` / `stack`).
  - _Criterios de aceptación:_ `schema/doctor.schema.json` modela con precisión `python`, `stack` y los diagnósticos de cumplimiento del proyecto; `doctor --json` pasa la validación de esquema en los 3 ecosistemas.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Zealakit Agent Skill para consumidores (`skills/zealakit/SKILL.md` `[NEW]`):**
  - Renombrar el skill de mantenedor existente `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` para eliminar la ambigüedad de nombre/propósito.
  - Crear el skill para consumidores `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, incluido dentro del paquete npm publicado `zealakit` (`"skills"` en `package.json:files`), documentando el bucle operativo del agente: Paso 0 Comprobación y actualización previa de versión → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Condiciones de parada.
  - Proveer `zealakit skill install [--dir <path>]` `[NEW]` (y opcionalmente instalar en `.agents/skills/zealakit/` durante scaffold/check) para que los proyectos y entornos de agentes puedan instalar/sincronizar el skill localmente.
  - _Criterios de aceptación:_ El skill pasa las comprobaciones de estilo/enlaces de `repo-docs`; un agente que ejecute únicamente a partir de las instrucciones de `SKILL.md` completa un bucle `plan` → `create` → `add` → `check` usando flags y nombres de herramientas MCP válidos.

- **FR-12 (`P0`) — Servidor MCP endurecido (`apps/mcp/src/server.ts`):**
  - Expone 8 herramientas: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (se eliminan `recommend` y `list_templates.discovery`).
  - Aplica `resolveInsideRoot` en **todas** las herramientas que reciben rutas, incluyendo `plan` (evitando el sondeo de existencia de `../../etc`), corrige el error `rel.startsWith("..")` (`..foo`), elimina propiedades de entrada no declaradas en `validateInputSchema`, valida el sobre JSON-RPC 2.0 e `id`, se recupera de escrituras rechazadas en la `queue` de peticiones y gestiona errores de `input`.
  - _Criterios de aceptación:_ `tests/unit/mcp.test.ts` verifica las 8 herramientas, el rechazo de traversal en `plan`, la aceptación de `..foo`, la eliminación de claves extra y la ejecución de la herramienta `check`.

- **FR-13 (`P1`) — Sobre CLI `--json` estandarizado:**
  - Todos los comandos compatibles con `--json` (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) emiten JSON válido en `stdout` tanto para estados de éxito como de error, con cero fugas de texto plano en `stderr` cuando se pasa `--json`.
  - Sobre de error estandarizado en `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (con `info --json` manteniendo `{ schemaVersion, command, filters, data }` en éxito y el sobre de error en errores de uso).
  - _Criterios de aceptación:_ Cada fallo temprano de uso/validación en modo `--json` en todos los comandos produce JSON parseable en `stdout` acorde a su esquema y `stderr` vacío.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — Control de confianza para recipes externos y endurecimiento de archivos:**
  - En `create`, `add`, `outdated`, `doctor` y `check`, analizar las especificaciones externas y comprobar la caché local **antes** de realizar cualquier petición de red o extracción `tar`; exigir primero `--trust-external` (no interactivo) o confirmación interactiva (`initialValue: false` tanto en `create` como en `add`). Añadir `--trust-external` a `outdated` y `check`.
  - Rechazar `.` y `..` en `GITHUB_NAME`, leer bytes de archivo en flujo con corte estricto en `maxArchiveBytes` (evitando OOM cuando se omite `content-length`), rechazar archivos especiales de tar (`p`, `b`, `c`, `s`) y nombres de archivo con saltos de línea, pasar `--no-same-permissions --no-same-owner` a `tar -xzf`, corregir el push de recipes en colisión y la sobrescritura de ID duplicados en `apps/cli/src/external.ts`, reconocer rutas de Windows en `isExternalRecipeSpec` y añadir validación de URL/VCS PEP 508 y directivas `go.mod` para recipes externos de Python/Go en `packages/core/src/recipes/data.ts`.
  - _Criterios de aceptación:_ Las pruebas de seguridad verifican cero llamadas de red y cero invocaciones de `tar` cuando se rechaza la confirmación externa o falta `--trust-external`.

- **FR-15 (`P0`) — Guardia de `install` en configuración de proyecto no confiable:**
  - `defaults.install: true` / `defaults.git: true` en `./zealakit.config.json` (o `install: true` en un preset de nivel de proyecto) nunca activan la instalación de paquetes ni `git init` en ejecuciones no interactivas (incluyendo `create app -w oxc` o `create app --preset p` sin `-y`), salvo que se solicite explícitamente mediante CLI `--install`/`--git`.
  - _Criterios de aceptación:_ La prueba confirma que `zealakit create app -w oxc` en un directorio con un `./zealakit.config.json` malicioso (`{"defaults":{"install":true}}`) no ejecuta `npm/pnpm install`.

- **FR-16 (`P0`) — Aislamiento de registro y adaptadores + seguridad de enlaces simbólicos:**
  - Mover `adapters` (y `detectors`) del `Map` global de módulo en `packages/core/src/scaffold/manifest.ts` a `Registry`, aislado mediante `AsyncLocalStorage` y limpiado con `clearRegistry()`; actualizar el JSDoc de `ZealakitOptions.ecosystems` en consecuencia.
  - Filtrar `withDefaultRecipes(scope, recipeIds, ecosystem)` por `ecosystem`.
  - Validar la existencia de la plantilla antes de resolver adaptadores en `plan.ts` y `validation/index.ts`; manejar enlaces simbólicos colgantes en `commit.ts` y `targetDir` de archivo regular en `target-dir.ts` (`ENOTDIR`); corregir la comparación `/var` → `/private/var` de macOS en `assertStagingRealPath`; comprobar enlaces simbólicos antes de `mkdirSync` y antes de sobrescribir archivos existentes en `writeStagedFile` compartido, `mergeGoSum`, `copyDocsChecker` y después de cada `copyRecipe`.
  - _Criterios de aceptación:_ Instancias concurrentes/secuenciales de `createZealakit({ ecosystems: [goEcosystem] })` y `createZealakit({ ecosystems: [nodeEcosystem] })` nunca comparten adaptadores ni filtran recipes predeterminados entre ecosistemas.

- **FR-17 (`P0`/`P1`) — Paridad de ecosistemas Python y Go:**
  - **Python (`P0`):** Corregir `packages/ecosystem-python/src/toml.ts` para que el cierre en línea `]` nunca elimine claves `[project]` posteriores, los comentarios `#` nunca se descomenten en dependencias activas, se preserven `[project] # comment` y CRLF, funcionen las cadenas con comillas simples y se respeten los extras PEP 508 y la normalización de mayúsculas/minúsculas en `recipeRequirements`.
  - **Go (`P1`):** Implementar `goManifestAdapter.planMerges()` sobre `recipe.manifest.goModules` con detección de conflictos; verificar `goModules` y documentos de agente en `validateGoOutput`; corregir `GO_VERSION_RE` y `extractGoVersionLabel` para prelanzamientos de Go (`go1.24rc1`); corregir la comprobación de punto en el primer segmento de `modulePathForProject`; añadir soporte de `redis` en `docker-go.ts`; corregir el `EINVAL` de spawn de `.cmd`/`.bat` en Windows y los bloqueos por tiempo de espera en tuberías de procesos nietos mediante el ejecutor compartido `@zealakit/core/ecosystem`.
  - **Paridad (`P1`):** Sincronizar `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` y `schema/create-result.schema.json` en los 3 ecosistemas; añadir cobertura de Python a `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) y `publish.yml`.

- **FR-18 (`P1`) — Seguridad y fiabilidad del monitor local de dependencias:**
  - Exigir `isAllowedMutationRequest` en `POST /api/refresh`; validar nombres de paquetes npm y limitar `registryCache` en `GET /api/versions`; calcular `latestPatch`/`latestMinor` por versión `declared` del manifiesto en lugar de almacenar en caché el resultado del primer manifiesto; respaldar y revertir archivos `.ts` de recipes modificados en actualizaciones masivas sin marcarlos como `lockfileSynced: true`; añadir bloqueo de concurrencia de mutaciones; devolver HTTP `400`/`413` para entradas inválidas; añadir tiempos de espera y límites de concurrencia a las peticiones al registro; fijar Pico CSS con SRI + CSP; actualizar los prompts de IA obsoletos de `Biome` a `Oxlint + Oxfmt` y añadir `@zealakit/ecosystem-python`.
  - _Criterios de aceptación:_ Las pruebas unitarias/de integración del monitor verifican el rechazo CSRF en `/api/refresh`, el rollback de archivos `.ts` de recipes ante una actualización masiva fallida y objetivos patch/minor precisos por manifiesto.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check` y `materialize` producen una salida idéntica para entradas y estado en disco idénticos. | Pruebas de snapshot y contrato (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | Cero llamadas de red o instalaciones de subprocesos externos ocurren durante `plan`, `check`, `info`, o `create`/`add`/`outdated`/`doctor` protegidos sin flags explícitos de consentimiento. | Prueba de sandbox sin red + pruebas unitarias de control de confianza. |
| **NFR-03** | **Performance** | `zealakit check` se completa en < 200 ms en un proyecto generado típico (sin preparación temporal); `getInfo()` almacena en caché la compatibilidad de recipes una vez por llamada (eliminando 3× barridos síncronos de FS `O(T × R)`). | Aserción de benchmark / tiempo en la suite unitaria. |
| **NFR-04** | **Contract Stability** | Todos los snapshots de CLI `--help`, esquemas JSON (`schema/*.schema.json`), códigos de salida (`0/1/2/3`), `zealakit.json` v1/v2 y exportaciones de `@zealakit/core` + `zealakit/api` están bloqueados por pruebas de contrato. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | Soporte completo para macOS (incluyendo realpaths `/var` → `/private/var`), Linux y Windows (shims `.cmd`/`.bat`, `PATH` entrecomillado, nombres de dispositivo reservados `con`/`nul`/`com1`…, preservación CRLF, rutas externas con barra invertida, sugerencias de error de enlaces simbólicos en Modo Desarrollador). | Pruebas unitarias multiplataforma de rutas y ejecutables + matriz CI. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, solo ESM, `oxlint --deny-warnings`, `oxfmt --check`, alias `type` (sin `interface`). El tarball publicado corrige la discrepancia de `types` en la raíz, incluye `skills/` + `schema/` y omite `dist/*.map` inflados (> 1,72 MB). | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | Las pruebas unitarias del CLI se ejecutan con `HOME` y `XDG_CONFIG_HOME` temporales aislados y nunca leen ni dependen de `~/.config/zealakit/config.json` del desarrollador. | La suite unitaria pasa de forma idéntica con `HOME` / `XDG_CONFIG_HOME` limpios o personalizados. |

---

## 6. Success Metrics & Release Readiness Criteria

El programa de cambio de enfoque estratégico y endurecimiento está listo para `1.0.0-beta.6` (y la posterior promoción a `1.0.0` tras validación externa) cuando **todas** las siguientes puertas pasan:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles` y `apps/cli/src/discovery` están eliminados; la búsqueda en todo el repositorio confirma cero referencias en código a `discovery` / `--discover` / `recommend` fuera de entradas históricas de `CHANGELOG.md`.
2. **All P0 & P1 Fixes Verified:** Cada problema P0 de seguridad/pérdida de datos (S1–S8, Python TOML, `presets.ts` `EPERM`, aislamiento de adaptadores de registro, `package.json` `types`/versión, `.gitignore`) y error P1 cuenta con una prueba de regresión dedicada.
3. **Compliance Engine Green:** `zealakit check --json` y MCP `check` pasan la validación de esquema (`schema/check.schema.json`) en fixtures de Node, Go, Python y workspaces stack, incluyendo recorridos completos de `--strict` y `--fix`.
4. **Agent Loop Verified:** Una prueba de integración automatizada simula el flujo de trabajo `skills/zealakit/SKILL.md` (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) mediante MCP y CLI `--json` con cero errores ni escrituras sin protección.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` y `pnpm test:integration` terminan todos con código `0` en `.github/workflows/ci.yml` y `.github/workflows/publish.yml`.
