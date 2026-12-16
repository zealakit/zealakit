# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**Statut du document :** Implémenté / Historique (`1.0.0-beta.6` sur `feat/ai-agent-compliance-pivot`)  
**BRD associé :** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md)  
**Dépôt :** `zealakit` (espace de travail racine)  
**Commit de référence :** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Conventions :** Imports ESM `.js`, alias `type` TypeScript (jamais `interface`), noms de fichiers en kebab-case, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Notation :** Tous les nouveaux fichiers, répertoires, commandes, outils et schémas proposés sont marqués `[NEW]`.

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

1. **Zéro couplage à `discovery/` ou `profiles/` :** `packages/core/src/discovery/**`, `packages/core/src/profiles/**` et `apps/cli/src/discovery/**` n'existent pas dans l'architecture cible.
2. **Zéro import direct CLI → Ecosystem :**
   - Supprimer `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` de [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14) ; valider les noms de projets via `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` exposé par `@zealakit/core/internal`.
   - Supprimer les imports directs de `detectGoEnvironment` et `detectPythonEnvironment` dans [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15) ; enregistrer un `ToolchainDetector` par écosystème dans `Registry` via `@zealakit/core/ecosystem` et invoquer `detectToolchain(ecosystem, options)` depuis core.
   - Supprimer le branchement codé en dur `node`/`go` dans [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92) ; valider `--ecosystem` par rapport à `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **Alignement du Workspace et de `tsconfig.json` :**
   - Ajouter `"apps/mcp"`, `"tests"`, `"scripts"` et `"monitor"` aux `references` du [tsconfig.json](../../../tsconfig.json) racine, ou documenter explicitement pourquoi `pnpm-workspace.yaml` ne couvre que `packages/*` et `apps/*` (ajouter un `"package.json"` privé minimal ou limiter `pnpm-workspace.yaml` à `packages/*` et `apps/cli` afin que `apps/api` et `apps/mcp` ne correspondent pas à `apps/*` sans manifestes).
   - Supprimer le champ racine trompeur `"types"` dans [package.json](../../../package.json#L118) (garder `"types"` strictement dans `exports["./api"]`, car `"."` exécute le binaire CLI).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Périmètre | Chemins exacts | Nombre |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` et `constants/index.ts` :**
   - Supprimer `DEFAULT_UI_FRAMEWORK_PREFERENCE` et `DefaultUiFrameworkPreference` de `ui-frameworks.ts` ; conserver `UI_FRAMEWORKS` et `UiFramework`.
   - Ne conserver que `ecosystems.js`, `recipe-categories.js`, `scopes.js` et `ui-frameworks.js` dans `constants/index.ts`.
2. **`packages/core/src/types.ts` :**
   - Supprimer l'import `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable` et `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts`, `packages/core/src/index.ts` et `apps/api/src/index.ts` :**
   - Supprimer `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()`, ainsi que tous les exports `./discovery/api/index.js` + `DiscoveryAnswers`.
   - Conserver `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts` :**
   - Supprimer les constantes Discovery (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), les exports `./discovery/api/index.js`, `./discovery/index.js`, `./profiles/index.js`, et `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts` :**
   - Incrémenter `INFO_SCHEMA_VERSION = 5 as const`.
   - Supprimer `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}`, et les fonctions de filtre/requête correspondantes.
6. **Registres des écosystèmes (46 fichiers) :**
   - Retirer les propriétés `discovery: { ... }` / `discoverable: false` de :
     - `packages/ecosystem-node/src/registry/templates.ts` (9 modèles) + 28 fichiers de recettes dans `packages/ecosystem-node/src/registry/recipes/*.ts` (conserver `hint` sur `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`, et `writeDocsProfile` sur `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 modèles) + 9 fichiers de recettes dans `packages/ecosystem-go/src/registry/recipes/*.ts` (conserver `writeDocsProfile` sur `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` sur `fastapi-api` & `python-worker`) + 6 fichiers de recettes dans `packages/ecosystem-python/src/registry/recipes/*.ts` (conserver `writeDocsProfile` sur `docs-python.ts`).
7. **CLI (`apps/cli/src/`) :**
   - `index.ts` : supprimer le bloc de démarrage `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability`, et mettre à jour les descriptions root/create/info.
   - `create.ts` : supprimer `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession` et `session.feedback`. Conserver un rejet explicite si quelqu'un passe `--discover` ou documenter la suppression dans `CHANGELOG.md`.
   - `prompts.ts` : supprimer `promptCreationMode()` et `runDiscoveryPrompts` ; `runInteractivePrompts()` retourne directement `Promise<ScaffoldConfig | null>` depuis la sélection manuelle de modèle/recette.
   - `options.ts`, `stack.ts`, `info.ts` : supprimer les options `discover`, `projectType`, `capability` et leurs branches de formatage.
8. **MCP, scripts, tests et documentation :**
   - `apps/mcp/src/server.ts` : supprimer `ZealakitApiError`, `list_templates.inputSchema.properties.discovery` et l'outil `recommend` (remplacé par `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts` : remplacer les 2 cas de test smoke `create --discover --json` (L211–260) par les cas smoke `create --dry-run --json`, `create --json` et `check --json`.
   - `schema/info.schema.json` : supprimer `projectTypes` et `capabilities`.
   - Éditer les 15 fichiers de test partiels (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) et régénérer `tests/fixtures/help/{root,create,info}.txt`.
   - Mettre à jour `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`, et ajouter une section `## Breaking` à `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` et `scripts/sync-shared-skills.ts`
- Appels `writeDocsProfile` dans `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (scanner de dépendances `discoverManifests`)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `hint: "Recommended"` des recettes dans `oxc.ts`, `hookform-zod.ts` et `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) et stack `zealakit.json` (`schemaVersion: 2`) restent inchangés et 100 % lisibles ; les projets `v1.0.0-beta.4` / `v1.0.0-beta.5` existants continuent de fonctionner avec `add`, `check`, `doctor` et `outdated`.
- `INFO_SCHEMA_VERSION` passe proprement de `4` → `5` ; `CHANGELOG.md` et `docs/stability.md` consignent la suppression incompatible de `discovery`, `--discover`, `recommend`, `ZealakitApiError` et des champs discovery d'`info` v4.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

Créer `packages/core/src/project/check.ts` `[NEW]` (en conservant `packages/core/src/project/checks.ts` comme un fin ré-export de compatibilité ou en migrant proprement les appelants). Il s'exécute **en lecture seule et hors ligne** par défaut — zéro staging en répertoire temporaire, zéro appel réseau, zéro installation par gestionnaire de paquets — sauf si `--fix` ou `--trust-external` est explicitement demandé.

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

Règles déclaratives optionnelles sur `TemplateConfig` et `RecipeConfig` dans `packages/core/src/types.ts` :

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

Lorsqu'elles sont omises, les règles sont dérivées automatiquement du répertoire du modèle, `shared/` + `overlays/<overlayId>/` de la recette, `scaffold/agent-entry.md`, `.agents/skills/*`, des dépendances/scripts du manifeste et de `.env.example`.

### 3.2 Deterministic Rule Catalog

| Code | Catégorie | Sévérité par défaut | Logique de vérification | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | Ni `zealakit.json` (v1) ni stack v2 n'existe ; retourne `isZealakitProject: false`. | `false` | Initialiser ou restaurer `zealakit.json` conforme à `schema/zealakit.schema.json`. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` échoue au contrôle JSON ou de schéma. | `false` | Corriger les champs invalides signalés dans `zealakit.json`. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` absent du registre actif. | `false` | Mettre à niveau `zealakit` ou vérifier l'id `template` dans `zealakit.json`. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | L'id de recette dans `manifest.recipes` n'est pas enregistré (intégré ou externe chargé). | `false` | Passer `--trust-external` si externe, ou mettre à niveau `zealakit`. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | Mettre à niveau le `zealakit` installé vers `>= <kitVersion>`. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | L'entrée `github:` dans `externalRecipes` n'a pas de `sha`. | `false` | Réappliquer ou épingler le `sha` de commit dans `zealakit.json`. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | Présence de `overlays/`, `shared/`, `scaffold/` ayant fuité ou d'un `pnpm-workspace.yaml` errant. | `false` | Supprimer le chemin de métadonnées du kit ayant fuité `<path>`. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` et un `src/` de premier niveau existe (ex. `nuxt`). | `false` | Déplacer les fichiers de `src/` vers `<srcDir>/` et supprimer `src/`. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | Tout lien symbolique dans le projet pointe hors de `fs.realpathSync(root)`. | `false` | Remplacer le lien symbolique sortant `<path>` par une cible interne ou un fichier réel. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | Fichier de recette attendu manquant (normalise `_gitignore` racine et imbriqué → `.gitignore`). | `false` | Restaurer `<path>` via `zealakit add <recipe> --overwrite-files` ou copie manuelle. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | Violation de `structure.requiredFiles`, `requiredDirs` ou `forbiddenPaths` du modèle/recette. | `false` | Créer/supprimer `<path>` selon le contrat de structure du modèle/recette. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | `.cursor` existe sans `.agents`, ou `.agents` n'est pas un répertoire réel dans la racine. | `false` | Créer le répertoire `.agents/` et relier `.cursor -> .agents`. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` manquant, pas un lien symbolique, cible `!== ".agents"` ou pointe hors de `realRoot`. | `true` | Exécuter `zealakit check --fix` ou `ln -sfn .agents .cursor`. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | `AGENTS.md` ou `CLAUDE.md` manquant alors que le modèle/recettes attendent une doc agent. | `false` | Restaurer `AGENTS.md` / `CLAUDE.md` depuis le modèle. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | Lignes non vides de `<recipe>/scaffold/agent-entry.md` absentes de `AGENTS.md` / `CLAUDE.md`. | `true` | Exécuter `zealakit check --fix` pour insérer l'entrée manquante dans `<doc>`. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | `.agents/skills/<name>/SKILL.md` du modèle/recette manquant dans `.agents/skills/` du projet. | `true` | Exécuter `zealakit check --fix` pour restaurer la skill `<name>`. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | `docs`/`docs-go`/`docs-python` appliqué, mais `.agents/skills/repo-docs/profile.json` ou `scripts/check-docs.mjs` manquant/invalide. | `true` | Exécuter `zealakit check --fix` pour restaurer `scripts/check-docs.mjs` / `profile.json`. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | Manifeste d'écosystème (`package.json`, `go.mod` ou `pyproject.toml`) manquant. | `false` | Restaurer le manifeste manquant `<path>`. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Dépendance déclarée par une recette appliquée absente dans `package.json` / `go.mod` / `pyproject.toml`. | `false` | Ajouter `<pkg>` (`<range>`) à `<manifestPath>` ou exécuter `zealakit add`. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Script déclaré par une recette appliquée absent de `package.json`. | `false` | Ajouter le script `<name>` à `package.json`. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | `node_modules` / `go.sum` / `.venv` manquant (via `adapter.dependencyStatus`). | `false` | Exécuter `<pm> install` / `go mod tidy` / `uv sync`. |
| `ENV_FILE_MISSING` | `env` | `warn` | `.env.example` existe, `.env` n'existe pas. | `false` | Exécuter `cp .env.example .env` et renseigner les secrets. |
| `ENV_KEY_MISSING` | `env` | `warn` | Clé déclarée dans `.env.example` (ou `structure.requiredEnvKeys`) absente de `.env` (ou `.env.example`). | `false` | Ajouter `<KEY>=` à `.env` (ne jamais commiter de vrais secrets). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` exécute **uniquement** les correctifs où `autoFixable === true` :

1. `AGENT_CURSOR_SYMLINK_INVALID` : Appelle `ensureCursorAgentsSymlink(root)` (vérifie d'abord que `.agents` est un répertoire réel dans la racine ; signale l'astuce du Mode Développeur Windows sur `EPERM`/`EACCES`).
2. `AGENT_ENTRY_MISSING` : Appelle `insertAgentEntry()` (avec callback replacer + normalisation CRLF) pour ajouter les lignes manquantes de `scaffold/agent-entry.md` aux fichiers `AGENTS.md` / `CLAUDE.md` existants.
3. `AGENT_SKILL_MISSING` : Copie les répertoires `.agents/skills/<name>/` manquants depuis les sources de modèles/recettes du kit en utilisant les vérifications de sécurité `assertStagingRealPath` avant écriture.
4. `AGENT_DOCS_PROFILE_INVALID` : Copie le fichier `scripts/check-docs.mjs` manquant via `copyDocsChecker(root)` (n'écrase jamais un `profile.json` personnalisé par l'utilisateur).

**Garde de sécurité :** Si la cible se trouve dans un arbre de travail git sale (`git status --porcelain` non vide), `--fix` refuse les modifications à moins que `--force` ne soit passé. Après application des correctifs, `checkProject` est ré-exécuté afin que `summary` et `ok` reflètent l'état post-correction.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Commande (`apps/cli/src/check.ts` `[NEW]`) :** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Prend en charge les projets simples (`zealakit.json` v1) et les espaces de travail stack (`zealakit.json` v2) : vérifie tous les membres de `stack` (en retournant `stack: Record<string, ProjectCheckReport>`) ou filtre sur `--app <name>`.
  - **Codes de sortie :** `0` si `ok === true` (si `isZealakitProject === false`, `check` émet `MANIFEST_MISSING` avec `severity: "error"`, donc `ok === false` et le code de sortie est `3`) ; `3` lorsque `summary.errors > 0` ou (`strict && summary.warnings > 0`) ; `2` sur drapeaux invalides / `--app` inconnu ; `1` sur erreurs internes.
- **Relation avec `zealakit doctor` (`apps/cli/src/doctor.ts`) :**
  - `doctor` vérifie les **chaînes d'outils d'exécution locales** (`node`, `go`, `python`) **et** appelle `checkProject` / vérification de stack mis à niveau lorsqu'il est dans un projet Zealakit (en dehors d'un projet Zealakit, `doctor` N'échoue PAS sur `MANIFEST_MISSING`, préservant l'usage de `doctor` pour vérifier des postes neufs).
  - Corriger la comparaison de version Node dans `doctor.ts:55-64` pour analyser `major.minor.patch` complet par rapport à `engines.node` (`>=22.12.0`).
  - Mettre à jour `schema/doctor.schema.json` pour inclure `python`, `stack` et `diagnostics: StructureDiagnostic[]` optionnel dans `project`.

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

Actuellement `.agents/skills/zealakit/SKILL.md` documente la **maintenance du dépôt Zealakit lui-même**. Pour livrer une skill consommateur propre sans collision :

1. Renommer `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` et mettre à jour les références dans [AGENTS.md](../../../AGENTS.md#L8-L9) et `.agents/rules/zealakit.mdc`.
2. Créer la skill consommateur dans `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` :
   - Ajouter `"skills"` à `"files"` dans le [package.json](../../../package.json#L10-L33) racine.
   - Définir `"userSkills": "skills"` dans [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15).
   - Ajouter `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`) qui copie `skills/zealakit/` dans `<dir>/.agents/skills/zealakit/` et assure en toute sécurité le lien symbolique `.cursor -> .agents`.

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

| Outil | Écritures | Arguments clés | Comportement et durcissement |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | Paramètre `discovery` supprimé ; clés inconnues retirées. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | Clés inconnues retirées avant `getRecipes`. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **Appelle désormais `resolveInsideRoot(root, config.projectName)`** avant `zealakit.scaffold.plan` pour que `../../etc` ne puisse pas sonder `destinationExists`. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | Exige `confirm === true` et `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Par défaut `dryRun: true` ; confiné via `resolveInsideRoot`. |
| `check` `[NEW]` | `true` (quand `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | Par défaut `strict: false, fix: false` ; confiné via `resolveInsideRoot` ; exécute `zealakit.project.check`. |
| `doctor` | `false` | `projectDir?` | Confiné via `resolveInsideRoot`. |
| `outdated` | `false` | `projectDir?` | Confiné via `resolveInsideRoot`. |

Correctifs supplémentaires du serveur MCP dans [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts) :

1. Corriger la vérification de préfixe `resolveInsideRoot` (`L70`, `L79`) : remplacer `rel.startsWith("..")` par `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(afin que`..foo` réussisse).
2. Gérer le répertoire `root` manquant dans `resolveInsideRoot` (`L75-77`) avec une `ToolError` au lieu d'un `ENOENT` brut.
3. Retirer les propriétés inconnues dans `validateInputSchema` (`L270-301`) en retournant un nouvel objet contenant uniquement les clés de `schema.properties`, éliminant les casts `args as never` (`L111`, `L126`).
4. Valider `message.jsonrpc === "2.0"` et le type de `id` (`string | number | null`) dans `handleMessage` (`L327-337`).
5. Intercepter les rejets dans la chaîne de promesses `queue` (`L404-414`) et attacher `options.input.on("error", ...)` afin qu'une erreur `EPIPE` ne bloque pas définitivement le flux.
6. Maintenir un compteur incrémental `bufferBytes` au lieu d'appeler `Buffer.byteLength(buffer, "utf8")` à chaque chunk (`L423`, `L440`).
7. Omettre le chemin brut du système de fichiers hôte de `root` dans `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

Créer `apps/cli/src/json-output.ts` `[NEW]` :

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

Règles appliquées à `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate` et `preset list` :

- Lorsque `--json` est passé, **zéro** erreur ou avertissement en texte brut ne va vers `stderr` ; tous les échecs appellent `emitJsonError(code, messages)` sur `stdout` avec le `ExitCode` correspondant (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- Corriger [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493) : vérifier les conflits `--stack` _avant_ `applyPreset`, passer les `options` résolues (y compris `pm`, `install`, `git` et `yes: json ? true : options.yes`) à `runStackCreate`, et corriger [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) afin que `ExitCode.INTERNAL` émette `"internal"` au lieu de `"validation"`.
- Aligner les enveloppes d'erreur de `recipe validate --json` et `preset list --json` sur `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Adapters et détecteurs de toolchain par registre (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`) :**
   - Déplacer `adapters: Map<EcosystemId, ManifestAdapter>` et `detectors: Map<EcosystemId, ToolchainDetector>` dans `Registry`.
   - `clearRegistry()` vide `templateMap`, `recipeMap`, `adapterMap` et `detectorMap`.
   - Mettre à jour le JSDoc de `ZealakitOptions.ecosystems` dans [client.ts](../../../packages/core/src/client.ts#L41-L45) pour documenter l'isolation par instance via `AsyncLocalStorage`.
2. **Valeurs par défaut scopées par écosystème (`packages/core/src/registry/catalog.ts:112-118`) :**
   - Changer la signature en `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` et filtrer `recipe.ecosystem === ecosystem` lorsque `ecosystem` est fourni (ou dériver de `template.ecosystem` dans `plan.ts:88`).
3. **Garde de modèle inconnu et cohérence de retour :**
   - Dans [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) et [validation/index.ts](../../../packages/core/src/validation/index.ts#L44), retourner prématurément avec des erreurs de validation si `getTemplate(config.templateId)` vaut `undefined` avant d'appeler `getManifestAdapterForConfig` ou `validateProjectName`.
   - Dans [client.ts](../../../packages/core/src/client.ts#L226), retourner `recipeIds: [...plan.config.recipeIds]` (correspondant à `DiscoveryApi` et reflétant les valeurs par défaut/dépendances résolues).
   - Supprimer `ScaffoldConfig.targetDir` inutilisé (`types.ts:175`) et la Map `requiredBy` inutilisée (`resolve-recipes.ts:41,59-61`).
   - Résoudre paresseusement `getPackageRoot()` et `getKitVersion()` dans `packages/core/src/scaffold/paths.ts` avec `try/catch` autour de `JSON.parse` afin que des fichiers `package.json` ancêtres malformés ne fassent jamais planter l'import du module.
4. **Transformations, docs agent, commit et sécurité des fichiers :**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)) : émettre `"null"` pour les éléments de tableau `undefined`, omettre les entrées d'objet dont la valeur est `undefined`, et valider que la racine est un objet simple dans `transform.json`. Prendre en charge `\r?\n` dans `transformSource` et rejeter un `marker: ""` vide.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)) : utiliser des callback replacers `(_, m) => \`\${m}\${block}\``(évitant la corruption`$&`/`$1`) et des matchers d'en-tête `\r?\n` afin que les fichiers CRLF n'ignorent jamais silencieusement les entrées.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) et `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)) : sonder via `lstatSync` en interceptant `ENOENT` / `ENOTDIR` au lieu de `existsSync` (gérant proprement les liens symboliques pendants et les cibles de fichiers réguliers).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) & [add.ts](../../../packages/core/src/project/add.ts#L393) : comparer `fs.realpathSync(root)` au lieu du `root` lexical (corrige `/var` → `/private/var` sous macOS).
   - Réconcilier les règles `_gitignore` (racine + imbriqué) et `vendor` / `TEMPLATE_SKIP_NAMES` dans un unique helper partagé utilisé par `inventory.ts`, `copy.ts` et `check.ts`.
   - Dans `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)), appeler `assertStagingSymlinksSafe(targetDir)` après **chaque** `copyRecipe` ; vérifier `assertStagingRealPath` sur la destination dans `copyDocsChecker`.
   - Envelopper le rollback d'`applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) et le nettoyage de `stack.ts:299` dans `try/catch` ; durcir `readStackManifest` (`stack.ts:322-339`) pour les éléments non-tableaux/primitifs ; remplacer les recherches par crochets sur des objets simples par `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - Mettre en cache `checkRecipeCompatibility` par appel à `getInfo()` (`info/queries.ts`) et réutiliser `buildScaffoldPlan` une fois dans `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Exporter ces primitives partagées depuis [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) et supprimer les doublons 3×/6× dans `ecosystem-node`, `ecosystem-go` et `ecosystem-python` :

1. **`writeStagedFile(targetDir, relativePath, content)` :**
   - Appelle `resolveStagingPath(targetDir, relativePath)`, vérifie `assertStagingRealPath` sur l'ancêtre existant le plus profond **avant** `fs.mkdirSync(dir, { recursive: true })`, vérifie `assertStagingRealPath(targetDir, dir)`, et vérifie `lstatSync(file)` (s'il existe, ne doit pas être un lien symbolique et `assertStagingRealPath(targetDir, file)` doit réussir) **avant** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)` :**
   - Implémentation unique remplaçant `appendEnvExample` (`ecosystem-node`) et les deux copies de `appendEnvSection` (`ecosystem-go`, `ecosystem-python`), utilisant la sécurité de `writeStagedFile`.
3. **`runProcess` & `resolveExecutable(name)` & `ToolchainStatus` :**
   - Migrer `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (supprimant les guillemets PATH sous Windows, priorisant `.cmd`/`.exe`/`.bat` via `PATHEXT` par rapport aux scripts POSIX sans extension), et `defaultRunCommand` → `runProcess` (gérant `.cmd`/`.bat` sous Windows en toute sécurité, plafonnant les tampons stdout/stderr et résolvant immédiatement au timeout même si des processus enfants gardent les pipes ouverts).
   - Exporter `registerToolchainDetector(ecosystem, detector)` afin que `doctor` interroge les détecteurs enregistrés sans importer directement les paquets d'écosystèmes.
   - Appliquer une vérification par liste blanche à l'exécution sur `PackageManager` (`npm | pnpm | yarn | bun`) dans `ecosystem-node/src/manifest/adapter.ts` avant le spawn.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`) :**
  - Remplacer le balayage ligne par ligne fragile dans `packages/ecosystem-python/src/toml.ts` par un véritable parseur TOML (`smol-toml` ou `@iarna/toml` dans les deps du workspace core/python) pour des lectures exactes + un outil de mise à jour chirurgicale de tableaux préservant les commentaires (supprime les commentaires `#` avant d'extraire les chaînes, gère le `]` fermant en ligne sur la ligne du dernier élément, prend en charge `[project] # comment` et les chaînes à guillemets simples, et préserve CRLF).
  - Corriger `recipeRequirements` dans `packages/ecosystem-python/src/manifest/adapter.ts:58-72` pour normaliser les noms PEP 508 + extras triés (`psycopg[binary]` vs `psycopg[pool]`, insensible à la casse) pour la détection de conflits et la déduplication.
  - Mettre à niveau `packages/ecosystem-python/src/detect.ts` vers un `ToolchainDetector` DI asynchrone retournant `ToolchainStatus` + `issues[]` avec timeout et prise en charge des shims Windows.
  - Rejeter les noms de paquets réservés Python et les noms de périphériques réservés Windows (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) dans `validateProjectName` des 3 écosystèmes.
- **Go (`packages/ecosystem-go/`) :**
  - Implémenter `goManifestAdapter.planMerges(config)` lisant `recipe.manifest.goModules` avec détection de conflits entre recettes.
  - Mettre à niveau `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) pour valider les `goModules` requis dans `go.mod` et les docs agent (`AGENTS.md` / `CLAUDE.md`).
  - Corriger `version.ts:7-31` : ancrer `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) et autoriser les pré-versions dans `extractGoVersionLabel` (`go1.24rc1`).
  - Corriger `modulePathForProject` (`manifest/adapter.ts:24-26`) pour vérifier `.` dans le **premier** segment de chemin (`firstSegment.includes(".")`) plutôt que n'importe où dans `projectName`.
  - Corriger `mergeGoSum` (`registry/recipes/shared.ts:45-48`) pour appeler `assertStagingRealPath` _avant_ `fs.readFileSync`.
  - Ajouter le service `redis` et la prise en charge de `REDIS_URL` à `docker-go.ts`.
- **Node (`packages/ecosystem-node/`) :**
  - Envelopper la lecture/analyse/écriture de `package.json` dans `postGenerate` dans `try/catch` (retournant `{ status: "failed", message }` selon le contrat `ManifestAdapter`) et ancrer la regex semver (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - Ajouter une vérification de conflit croisé `dependencies` vs `devDependencies` dans `planPackageMerges` (`package-plan.ts:34-75`).
  - Valider les sorties `JSON.parse` avec `isJsonObject` dans `oxc.ts`, `biome.ts` et `define.ts`, et utiliser des callback replacers dans les transformations de `define.ts`.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **Porte de confiance des recettes externes (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`) :**
   - Séparer l'analyse (`parseExternalSpec` + vérification de succès du cache) de la récupération réseau/extraction tar (`resolveExternalRecipe`).
   - Uniquement lorsqu'il existe des spécifications `github:` non mises en cache : exiger `--trust-external` lors des exécutions non interactives/`--json`, ou demander interactivement avec `initialValue: false` dans `create.ts` **et** `add.ts` **avant** d'appeler `fetch` ou `tar`.
   - Ajouter le drapeau `--trust-external` à `zealakit outdated` et `zealakit check` (ne jamais récupérer implicitement des spécifications `github:` non mises en cache).
   - Dans `external.ts` : rejeter `.` et `..` dans `GITHUB_NAME` ; diffuser `response.body` avec un compteur d'octets strict interrompant à `maxArchiveBytes` (prévenant les DoS OOM par morceaux) ; rejeter les entrées tar `p`, `b`, `c`, `s` et les retours à la ligne dans `tar -tzf` ; passer `--no-same-permissions --no-same-owner` à `tar -xzf` ; reconnaître les chemins Windows dans `isExternalRecipeSpec`.
   - Dans `apps/cli/src/external.ts` : ne pas pousser les recettes en conflit dans la liste retournée (`L53`), et rejeter les IDs de recettes externes en double.
   - Dans `packages/core/src/recipes/data.ts` : ajouter le blocage PEP 508 URL/VCS/`file://` pour les recettes Python externes et le blocage d'injection de directive/replace dans `go.mod` pour les recettes Go externes.
2. **Garde `install` de configuration projet & correctifs de presets (`apps/cli/src/presets.ts`, `create.ts`) :**
   - Ignorer `install: true` et `git: true` provenant de `./zealakit.config.json` local au projet (`defaults` ou presets du projet) lors de l'exécution non interactive, sauf si `--install` / `--git` est explicitement passé en CLI.
   - Dans `readConfigFile` (`presets.ts:51-58`), séparer les erreurs `fs.readFileSync` (`EPERM`/`EACCES`) des erreurs `JSON.parse` et rejeter les racines JSON qui ne sont pas des objets simples.
   - Prendre en charge `defaults.packageManager` aux côtés de `defaults.pm` ; supprimer l'ancien `presets.json` dans `removePreset` uniquement _après_ la réussite de `writeUserPresets`.
3. **Serveur & UI Monitor (`monitor/server.ts`, `monitor/index.html`) :**
   - Exiger `isAllowedMutationRequest(req)` sur `POST /api/refresh` (protection CSRF) et durcir la vérification `content-type` (`=== "application/json"` ou `application/json; charset=utf-8`).
   - Valider les noms de paquets sur `GET /api/versions?name=` (regex de nommage npm, rejeter `..` / traversée de chemin) et plafonner la taille de `registryCache` (LRU / max 500 entrées).
   - Calculer `latestPatch` / `latestMinor` par clé `(package, declaredVersion)` plutôt que de mettre en cache la ligne de base du premier manifeste pour tous les manifestes.
   - Sauvegarder et restaurer (rollback) les fichiers `.ts` de recettes en cas d'échec des mises à jour en masse, ne pas définir `lockfileSynced: true` pour les modifications `.ts` de recettes, ajouter un verrou mutex de mutation en mémoire, et retourner HTTP `400` / `413` pour les erreurs de validation/taille de corps au lieu de `500`.
   - Ajouter `AbortSignal.timeout(10_000)` + limite de concurrence (8) aux requêtes npm ; ajouter SRI `integrity` + `Content-Security-Policy` pour Pico CSS ; corriger les liens `npmjs.com` scopés (`@scope/pkg`) ; mettre à jour les prompts IA obsolètes `Biome` vers `Oxlint + Oxfmt` + paquets de l'écosystème Python.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Élément | Fichier | Correctif exact |
| :-- | :-- | :-- |
| Alignement de version | `package.json:3`, `CHANGELOG.md` | Passer `version` à `1.0.0-beta.6`, ajouter les notes de version `1.0.0-beta.5` / `1.0.0-beta.6`, remplacer l'ancien `pnpm fmt` par `pnpm format`. |
| Bug `types` racine | `package.json:118` | Supprimer `"types": "./dist/types/apps/api/src/index.d.ts"` au niveau supérieur (`types` reste sous `exports["./api"].types`). |
| Embonpoint tarball | `package.json:10-33`, `.npmignore` | Ajouter `"skills"` et `"!dist/**/*.map"` à `files` (économise ~1,72 Mo) ; synchroniser les exclusions de `.npmignore` avec `package.json`. |
| Dotfiles `.gitignore` | `.gitignore:18` | Changer `/templates/*/_gitignore` → `/templates/**/_gitignore` afin qu'un `pnpm pack` interrompu ne laisse jamais de fichiers sales dans les répertoires à 2 niveaux. |
| Garde smoke du pack | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | Remplacer l'ancien contrôle `^src\/` par `^(apps\|packages\|scripts\|tests\|monitor)\/` ; supporter les guillemets simples et `export ... from` dans `check-exports.ts`. |
| Cohérence dist-tag | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | Partager la regex exacte de pré-version `/-(alpha\|beta\|rc\|next)\./i` avec repli sur `"next"`. |
| Épinglage Dockerfile | `recipes/python/docker-python/overlays/*/Dockerfile:3` | Épingler `ghcr.io/astral-sh/uv:<version>` au lieu de `:latest` ; aligner les Dockerfiles Node où Nuxt requiert `22.22+`. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]` :** Défini au §3.5.
- **`schema/discovery-response.schema.json` :** Supprimer.
- **`schema/info.schema.json` :** Mettre à jour vers `INFO_SCHEMA_VERSION = 5` (supprimer `projectTypes` et `capabilities`).
- **`schema/outdated.schema.json` :** Étendre l'enum `entries[].field` à `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json` :** Ajouter le schéma de manifeste `"python"` aux côtés de `"npm"` et `"go"`.
- **`schema/doctor.schema.json` :** Ajouter `"python"` (`PythonEnvironmentReport`), `"stack"` et `project.diagnostics` (`StructureDiagnostic[]`) optionnels.
- **`schema/create-result.schema.json` :** Autoriser `postGenerate.packageManager` à refléter Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml` :**
  - Ajouter `permissions: { contents: read }` au niveau supérieur.
  - Épingler toutes les GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) sur des SHA de commit immuables.
  - Ajouter la configuration Python + `uv` et exécuter `pnpm test:python` aux côtés de `pnpm test:go`.
  - Éliminer les exécutions de tests en double `quick` vs `test` ; envisager d'ajouter un déclencheur `pull_request` sur `main` (aux côtés de `workflow_dispatch`) si des vérifications automatiques de PR sont souhaitées.
- **`.github/workflows/publish.yml` :**
  - Ajouter `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go` et `pnpm test:python` avant publication ; supprimer 3 exécutions redondantes de `pnpm build` ; épingler les SHA des actions.
- **Harnais de test & couverture Python :**
  - Isoler `HOME` et `XDG_CONFIG_HOME` dans les tests unitaires CLI (et passer explicitement `--config` / environnement temporaire dans `contract-cli.test.ts` afin que les snapshots `preset --help` ne dépendent jamais de `XDG_CONFIG_HOME` de l'hôte).
  - Ajouter les modèles/recettes Python (`fastapi-api`, `python-worker`) à `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (y compris `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs` et `tests/fixtures/projects/`.
  - Ajouter de nouveaux fichiers de test `[NEW]` : `tests/unit/project-check.test.ts` (moteur de structure + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (vérifie zéro appel réseau/tar avant confirmation), `tests/unit/python-toml.test.ts` (`]` multi-ligne, commentaires `#`, extras, CRLF) et `tests/unit/registry-isolation.test.ts`.
- **Liste de contrôle de synchronisation documentaire :** Mettre à jour `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc` et `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Supprimer :** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 fichiers de constantes Discovery, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` et 16 tests unitaires Discovery.
- **Éditer :** Retirer `discovery` du core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), des 46 fichiers de registres d'écosystèmes, du CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), de `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json`, ainsi que des 15 fichiers de test partiels + snapshots d'aide.
- **Correctifs P0 de sécurité et de perte de données :**
  - Porte de confiance des recettes externes avant réseau/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - Garde `install` dans `./zealakit.config.json` non fiable (`presets.ts`, `create.ts`) + séparation des erreurs `EPERM`.
  - Confinement de chemin `plan` MCP + correctif `..foo` + suppression d'entrées + récupération de `queue` (`apps/mcp/src/server.ts`).
  - Correctif du parseur/éditeur TOML Python (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - `package.json` racine (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Porte de vérification :**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (les 10 tsconfigs)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (avec `HOME`/`XDG_CONFIG_HOME` isolés)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Ajouter / Mettre à niveau :**
  - Implémenter `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]`, et mettre à niveau `apps/cli/src/doctor.ts` (y compris le correctif semver minor/patch Node).
  - Déplacer `adapters` & `detectors` dans `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) et filtrer `withDefaultRecipes` par `ecosystem`.
  - Extraire les helpers partagés `@zealakit/core/ecosystem` (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) et supprimer les imports directs CLI depuis les paquets d'écosystèmes.
  - Implémenter `goManifestAdapter.planMerges()`, correctifs de version pré-version Go, Redis dans `docker-go.ts`, gestion d'erreur `postGenerate` Node, correctif `undefined` dans `stringifyJsonDocument`, correctif CRLF/`$` dans `insertAgentEntry`, correctif lien symbolique pendant dans `commit.ts`, mise en cache de compatibilité `getInfo()`, et synchroniser `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - Ajouter la parité Python dans `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts` et `tests/unit/project-check.test.ts` `[NEW]`.
- **Porte de vérification :**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Ajouter / Mettre à niveau :**
  - Renommer `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - Rédiger `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]`, et `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`) ; ajouter l'outil MCP `check` `[NEW]`.
  - Standardiser la sortie CLI `--json` via `apps/cli/src/json-output.ts` `[NEW]` et corriger `create --stack --json`.
  - Durcir `monitor/server.ts` + `monitor/index.html` (CSRF sur `/api/refresh`, validation `/api/versions` + cache borné, cibles par manifeste, rollback `.ts` de recettes, verrou de concurrence, SRI/CSP, prompts Oxlint/Python).
  - Mettre à jour `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, épinglage Dockerfile Python, et synchronisation complète de la documentation (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **Porte de vérification (Suite de sortie complète) :**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
