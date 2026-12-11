# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**Statut du document :** Implémenté / Historique (`1.0.0-beta.6` sur `feat/ai-agent-compliance-pivot`)  
**Dépôt :** `zealakit` (espace de travail racine)  
**Commit de référence :** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Jalons cibles :** `1.0.0-beta.6` (repositionnement + moteur de conformité + durcissement P0/P1) → `1.0.0` (contrat stable)  
**Date :** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit fonctionne actuellement comme un générateur d'échafaudages de projets multi-écosystèmes (Node/TypeScript, Go, Python) basé sur des recipes, composé de quatre paquets (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), de quatre surfaces (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), de 14 modèles de base et de 43 recipes composables.

Environ 5 300 lignes de code réparties entre `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` et 18 modules de constantes dédiés à discovery implémentent **Project Discovery** — un questionnaire déterministe, un moteur de notation pondérée de modèles/recipes et un magasin local de retours de session initialement conçu pour aider les utilisateurs non techniques à choisir une stack.

### 1.2 Why Pivot Now

1. **Correspondance d'intention redondante :** Les agents de codage IA (Claude Code, Cursor, Codex, OpenCode) déduisent déjà directement les choix de stack à partir du contexte du dépôt et des exigences en langage naturel. Maintenir des arborescences de questionnaires parallèles, des poids de notation et des métadonnées de profils dans Zealakit duplique un raisonnement que les agents effectuent nativement tout en créant une large surface (`profiles`, `discovery`, outil MCP `recommend`, 16 suites de tests unitaires) qui ralentit l'ajout de nouveaux modèles et écosystèmes (notez que les modèles Python définissent actuellement `discoverable: false` et manquent de couverture Discovery).
2. **Ce qui manque réellement aux agents et aux équipes :** Les agents ont besoin d'**exécution déterministe et de structure vérifiable**, pas d'un assistant de recommandation :
   - Inspection structurée du catalogue (`info --json`, `list_templates`, `list_recipes`).
   - Aperçus dry-run obligatoires (`plan --json`, `add --dry-run --json`) avant l'écriture sur disque.
   - Un **vérificateur de structure et de conformité** explicite et fail-closed (`zealakit check` `[NEW]` + `zealakit doctor` amélioré) retournant des diagnostics lisibles par machine (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) afin que les agents puissent vérifier et auto-corriger les projets générés dans une boucle déterministe (suivant la discipline de workflow d'agent d'`archify` : exécution guidée par skill, contrats JSON structurés, planification avant écriture et vérification structurelle automatisée).
   - Un **Zealakit Agent Skill (`SKILL.md`)** consommateur de premier ordre enseignant aux agents le workflow exact inspect → plan → gate → verify → remediate → stop.
3. **Dette de durcissement avant `1.0.0` :** Un audit complet de la base de code a révélé des lacunes P0/P1 dans le contrôle de confiance des recipes externes (exécution réseau/tar avant confirmation utilisateur), le confinement des chemins MCP `plan`, l'escalade `install: true` dans `zealakit.config.json`, l'isolation des adaptateurs de registre entre instances `createZealakit()`, la corruption des tableaux/commentaires TOML Python, les failles de sécurité/rollback de `monitor/server.ts` et la parité CI/schémas Python.

### 1.3 Strategic Direction

Repositionner Zealakit en tant que **AI-Agent-First Project Scaffolder & Structure Compliance Tool** qui :

1. **Retire complètement `discovery`**, réduisant la complexité de `@zealakit/core` et du CLI tout en accélérant la parité entre écosystèmes (Node, Go, Python).
2. **Élève la conformité structurelle au rang de capacité centrale du produit** via `zealakit check` `[NEW]`, `zealakit doctor` amélioré et MCP `check` `[NEW]`.
3. **Livre un Agent Skill consommateur de premier ordre** (`skills/zealakit/SKILL.md` `[NEW]`) accompagné d'outils MCP durcis et de contrats `--json` standardisés.
4. **Préserve 100 % de l'ergonomie CLI manuelle pour les humains** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), l'ensemble des 14 `templates/`, l'ensemble des 43 `recipes/`, et tout l'échafaudage d'agent généré dans les projets (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Contexte :** Invoqué dans un répertoire vide ou un projet Zealakit existant via `zealakit mcp` ou shell CLI (`--json`), guidé par `skills/zealakit/SKILL.md` `[NEW]`.
- **Parcours :**
  1. **Inspect :** Lit `zealakit.json` (en cas de modification d'un projet existant) ou interroge `list_templates` / `list_recipes` (MCP) ou `zealakit info --json` (CLI) pour identifier les IDs de modèle valides, les IDs de recipe, les incompatibilités et les chaînes `dependsOn`.
  2. **Plan (dry-run obligatoire) :** Exécute `plan` (MCP) ou `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` et inspecte `blockers`, `warnings`, `files`, `packageChanges` et `changes` (diffs de `conflict`).
  3. **Gate & Execute :** Passe à `create` (avec `confirm: true`) ou `add` (avec `dryRun: false`) uniquement lorsque `blockers` est vide et que l'intention utilisateur est confirmée. Ne passe jamais `--trust-external` ou `--overwrite-files` sans approbation explicite de l'utilisateur.
  4. **Verify :** Exécute `check` (MCP) ou `zealakit check --json` (plus `outdated --json` sur les projets existants) pour vérifier l'agencement, la documentation d'agent, le lien symbolique `.cursor`, les fichiers de recipe, l'alignement du manifeste et les clés `.env`.
  5. **Targeted Remediate :** Exécute `zealakit check --fix --json` (ou MCP `check` avec `fix: true`) pour les éléments `autoFixable: true`, ou applique les modifications `fixHint` à `path`, puis réexécute `check --json`.
  6. **Stop :** S'arrête après un maximum de 2 boucles de remédiation, en cas de `blockers` non résolus, d'arbre git sale bloquant `add`, ou de conflits sur des fichiers modifiés par l'utilisateur nécessitant un choix humain.

### 2.2 Persona 2 — Human Developer

- **Contexte :** Exécute `zealakit` de manière interactive dans un terminal ou via des drapeaux/scripts shell.
- **Parcours :**
  1. Exécute `zealakit create my-app` et passe directement à la sélection modèle/recipe `@clack/prompts` (sans sélecteur de mode Discovery).
  2. Ou exécute des flux déterministes basés sur des drapeaux : `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api`, ou des recipes externes (`-w ./local-recipe` / `-w github:org/repo`).
  3. Maintient les projets dans le temps avec `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` et `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Contexte :** Standardise l'architecture d'espaces de travail multi-dépôts ou multi-apps, les compétences d'agents IA et la fraîcheur des dépendances au sein d'une équipe.
- **Parcours :**
  1. Ajoute `zealakit check --strict --json` dans les pipelines CI/PR afin que toute dérive dans `AGENTS.md`, `.agents/skills/*`, les liens symboliques `.cursor`, les fichiers de recipe requis, les scripts ou les clés `.env.example` fasse échouer le build avec des diagnostics exploitables.
  2. Rédige des presets d'entreprise partagés (`./zealakit.config.json`) et des recipes externes déclaratifs (`recipe.json` validé via `zealakit recipe validate`).
  3. Maintient les dépendances du kit en interne avec `pnpm monitor` (`monitor/server.ts`) et consomme `zealakit/api` dans les portails développeurs internes ou scripts d'automatisation.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **Conserver à 100 %** | Les 14 modèles (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) et les 43 recipes (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **Conserver et durcir** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, lien symbolique `.cursor -> .agents`, injection `scaffold/agent-entry.md`, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **Conserver et améliorer** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **Conserver et aligner** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **Conserver** | `create` (interactif, drapeaux, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **Ajouter (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, outil MCP `check`, diagnostics structurés `zealakit.project.check()`, `doctor` amélioré. |
| **Consumer Agent Skill** | **Ajouter (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, renommage de la compétence mainteneur `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **Améliorer** | Contrôles de confiance des recipes externes, validation archive/cache/Python/Go, confinement des chemins MCP & filtrage de schémas, garde `install` config, adaptateurs de registre isolés, parseur/éditeur TOML Python, sécurité & rollback `monitor/`, parité CI/schémas Python. |

### 3.2 Out-of-Scope / Non-Goals

- **Questionnaires d'intention ou moteurs de notation de stack :** Zealakit ne pose pas de questions produit non techniques et ne classe pas les stacks par heuristiques pondérées.
- **Génération de code métier applicatif au niveau AST :** Les recipes appliquent des overlays, des fusions de manifestes et des transformations de fichiers déterministes ; Zealakit ne génère pas de modèles de domaine, routes ou gestionnaires CRUD à partir de schémas.
- **Télémétrie distante ou analytique cloud :** Aucune donnée d'utilisation, métrique de retour ou contenu de projet n'est envoyé sur le réseau.
- **Linting arbitraire de dépôts hors Zealakit :** `zealakit check` valide les dépôts régis par `zealakit.json` (v1) ou `zealakit-stack.json` (v2) ; pour les répertoires sans manifeste, il rapporte proprement `isZealakitProject: false` (tandis que `zealakit doctor` continue de rapporter l'état local des runtimes Node/Go/Python).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | Les agents IA sélectionnent directement les modèles/recipes ; supprime ~5,3k LOC et le couplage de profils au démarrage. | `zealakit info --json` / `zealakit/api` `metadata.*` + raisonnement d'agent guidé par `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 fichiers de constantes dans `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Uniquement consommés par le questionnaire Discovery, la notation et les filtres Discovery de `info`. | Constantes conservées : `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` sur `create`/`info`, `zealakit discovery` | `create` interactif passe directement aux invites manuelles de modèle/recipe ; le magasin de retours CLI n'est plus nécessaire. | `zealakit create` (interactif/drapeaux) et `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | Sans `profiles/`, `capabilities` et `projectTypes` n'ont plus de source de vérité ; passe `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | Supprime l'API de recommandation redondante avec/sans état ; conserve `ScaffoldValidationError` & `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 fichiers de tests | Artefacts de contrat morts une fois Discovery supprimé. | `schema/check.schema.json` `[NEW]` et mise à jour de `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`. |

> **Note explicite de préservation :** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, la découverte de manifestes de `monitor/` (`discoverManifests`) et les indices UI des invites manuelles (`hint: "Recommended"` dans `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) ne font **pas** partie de Project Discovery et restent intacts.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — `create` manuel direct et par drapeaux :**
  - `zealakit create` en mode interactif passe directement à la sélection manuelle de modèle/recipe `@clack/prompts` sans sélecteur de mode Discovery.
  - Le mode non interactif prend en charge `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json` et `-y/--yes`.
  - _Critères d'acceptation :_ L'exécution de `zealakit create --discover` quitte avec `ExitCode.USAGE` (`2`) en pointant vers `zealakit create` ; tous les tests unitaires, de scaffold et de contrat `create --json` hors discovery passent.

- **FR-02 (`P0`) — `add` incrémental et échafaudage `stack` multi-apps :**
  - `zealakit add <recipes...>` calcule les diffs par rapport à une base propre + zone cible, préserve par défaut les fichiers modifiés par l'utilisateur (en émettant des diffs unifiés), prend en charge `--overwrite-files` (avec sauvegardes), `--dry-run`, `--json`, `--force` (arbre git sale) et `--app <name>` pour les espaces de travail stack.
  - `zealakit create <name> --stack <spec>` génère des espaces de travail multi-apps avec `zealakit.json` racine (`schemaVersion: 2`).
  - _Critères d'acceptation :_ `create --stack ... --json` hérite des valeurs par défaut de configuration résolues et de `yes: true`, écrivant un JSON valide selon `schema/stack-result.schema.json` ; `applyAddPlan` enveloppe les restaurations de rollback dans `try/catch` afin que des échecs partiels de restauration ne masquent jamais les erreurs d'origine.

- **FR-03 (`P1`) — Workflows `preset` en couches et `recipe` externes :**
  - `zealakit preset list/save/remove` prend en charge la configuration en couches entre la configuration utilisateur (`$XDG_CONFIG_HOME/zealakit/config.json`) et `./zealakit.config.json`.
  - `zealakit recipe init` prend en charge `--ecosystem <node|go|python>` (rejetant les valeurs invalides au lieu de revenir silencieusement à `node`), et `zealakit recipe validate` valide `recipe.json` selon les règles Node, Go et Python.
  - _Critères d'acceptation :_ `readConfigFile` distingue les erreurs de permission du système de fichiers (`EPERM`/`EACCES`) du JSON invalide ; `removePreset` ne supprime l'ancien `presets.json` qu'après la réussite de `writeUserPresets` ; `defaults.packageManager` et `defaults.pm` sont tous deux acceptés.

- **FR-04 (`P1`) — Métadonnées de catalogue rationalisées (`info` v5) :**
  - `zealakit info` / `getInfo()` retourne les écosystèmes, portées, frameworks UI, catégories de recipes, modèles, recipes et règles de compatibilité sous `INFO_SCHEMA_VERSION = 5`, en excluant les profils Discovery, `projectTypes` et `capabilities`.
  - `getInfo()` met en cache `checkRecipeCompatibility` par invocation plutôt que de répéter 3× des balayages synchrones du système de fichiers `O(T × R)`.
  - _Critères d'acceptation :_ `zealakit info --json` est validé proprement par rapport à `schema/info.schema.json` mis à jour ; `zealakit info --discover`, `--project-type` et `--capability` échouent proprement avec `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Intégrité du catalogue de modèles et recipes :**
  - Les 14 modèles (`node`, `go`, `python`), 43 recipes, `overlays/<overlayId>/`, le repliement `srcDir` (ex. `app/` de Nuxt) et `scripts/sync-shared-skills.ts` (`repo-docs`) fonctionnent de manière identique après la suppression de Discovery.
  - _Critères d'acceptation :_ `pnpm check:skills` passe ; `inventory.ts`, `copy.ts` et les vérifications de structure partagent une règle unique et cohérente pour `_gitignore` (racine et imbriqué) et `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Documentation d'agent fiable et moteur de transformation :**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) gère les fins de ligne CRLF et les motifs `$` (`$&`, `$$`, `$1`) dans `agent-entry.md` sans corruption ni perte silencieuse.
  - `stringifyJsonDocument` émet un JSON valide lorsque des objets ou tableaux contiennent `undefined`.
  - _Critères d'acceptation :_ Les tests unitaires vérifient l'injection `AGENTS.md` CRLF, la préservation littérale de `$&`/`$1` dans `agent-entry.md` et la sortie JSON valide pour les propriétés/éléments `undefined`.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Moteur déterministe de structure et de conformité (`zealakit check` `[NEW]`) :**
  - Fournit la commande CLI `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) et le moteur central (`packages/core/src/project/check.ts` `[NEW]`, exposé via `zealakit.project.check()`).
  - Évalue la conformité à partir de `zealakit.json` (v1) ou `zealakit-stack.json` (v2) ainsi que des métadonnées de modèle/recipe selon cinq catégories :
    1. **`manifest` :** validité de `zealakit.json` / `zealakit-stack.json`, IDs de modèle/recipe connus, actualité de la version du kit, épinglage SHA des recipes externes.
    2. **`layout` :** absence de méta-répertoires du kit ayant fuité (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), conformité du repliement `srcDir` (pas de `src/` parasite sur `nuxt`), présence des fichiers de modèle/recipe (normalisation `_gitignore` → `.gitignore`), aucun lien symbolique s'échappant du realpath du projet, et tout `StructureRuleSet` déclaratif optionnel déclaré sur le modèle/recipe.
    3. **`agent-skills` :** validité du répertoire `.agents/`, lien symbolique relatif `.cursor` pointant littéralement vers `.agents` dans la racine, présence de `AGENTS.md`/`CLAUDE.md`, présence du contenu de `scaffold/agent-entry.md` de chaque recipe appliqué dans `AGENTS.md`/`CLAUDE.md`, présence de `.agents/skills/<name>/SKILL.md` pour chaque modèle/recipe, et profil `repo-docs` + `scripts/check-docs.mjs` lorsque `docs`/`docs-go`/`docs-python` est appliqué.
    4. **`dependencies` :** présence du fichier manifeste (`package.json`, `go.mod`, `pyproject.toml`), paquets/modules et scripts déclarés requis par les recipes appliqués, et état d'installation (`node_modules`, `go.sum`, `.venv`).
    5. **`env` :** présence de `.env.example` (lorsque les recipes émettent des sections env), vérification d'existence de `.env` et parité des clés entre `.env.example` et `.env`.
  - _Critères d'acceptation :_ S'exécute en lecture seule et hors ligne en < 200 ms sur les projets typiques sans préparer de copie temporaire ; ne lève jamais d'exception sur des fichiers illisibles ou des manifestes mal formés ; prend en charge les espaces de travail stack (`--app <name>` ou tous les membres).

- **FR-08 (`P0`) — Contrat JSON `StructureDiagnostic` exploitable & mode `--strict` :**
  - `zealakit check --json` produit une enveloppe validée par schéma (`schema/check.schema.json` `[NEW]`) contenant `summary` (`errors`, `warnings`, `info`, `autoFixable`) et `diagnostics: StructureDiagnostic[]`, où chaque élément inclut `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` et `autoFixable`.
  - Codes de sortie : `0` lorsqu'il y a zéro diagnostic `error` (et zéro diagnostic `warn` sous `--strict`) ; `3` lorsqu'un `error` existe (ou qu'un `warn` existe sous `--strict`) ; `2` pour les erreurs d'utilisation ; `1` pour les défaillances internes.
  - _Critères d'acceptation :_ Validé par rapport à `schema/check.schema.json` `[NEW]` pour les fixtures Node, Go, Python et stack dans `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Auto-remédiation structurelle sûre (`--fix`) :**
  - `zealakit check --fix` répare strictement les défauts structurels `autoFixable: true` : recréation des liens symboliques `.cursor -> .agents`, réinsertion des sections `agent-entry.md` manquantes dans `AGENTS.md`/`CLAUDE.md`, restauration des fichiers `.agents/skills/*` manquants depuis le kit et copie de `scripts/check-docs.mjs` manquant.
  - `--fix` n'écrase jamais le code source utilisateur, `.env` ou `package.json`/`go.mod`/`pyproject.toml`, et refuse les arbres git sales sauf si `--force` est passé.
  - _Critères d'acceptation :_ Retourne `appliedFixes` dans la sortie JSON et réévalue proprement les diagnostics après l'application des correctifs.

- **FR-10 (`P1`) — `zealakit doctor` amélioré :**
  - Intègre la vérification complète du runtime/chaîne d'outils (corrigeant la vérification semver minor/patch Node dans `apps/cli/src/doctor.ts:55-64`, `detectGoEnvironment` Go et `detectPythonEnvironment` Python amélioré) avec le nouveau rapport de conformité structurelle (diagnostics `project` / `stack`).
  - _Critères d'acceptation :_ `schema/doctor.schema.json` modélise fidèlement `python`, `stack` et les diagnostics de conformité du projet ; `doctor --json` passe la validation de schéma dans les 3 écosystèmes.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Zealakit Agent Skill consommateur (`skills/zealakit/SKILL.md` `[NEW]`) :**
  - Renommer la compétence mainteneur existante `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` pour lever toute ambiguïté de nom/objectif.
  - Créer la compétence consommateur `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, livrée dans le paquet npm publié `zealakit` (`"skills"` dans `package.json:files`), documentant la boucle opératoire de l'agent : Étape 0 Vérification et mise à niveau préalable de version → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Conditions d'arrêt.
  - Fournir `zealakit skill install [--dir <path>]` `[NEW]` (et installer optionnellement dans `.agents/skills/zealakit/` lors du scaffold/check) afin que les projets et environnements d'agents puissent installer/synchroniser la compétence localement.
  - _Critères d'acceptation :_ La compétence passe les vérifications de style/liens `repo-docs` ; un agent exécutant uniquement à partir des instructions de `SKILL.md` complète une boucle `plan` → `create` → `add` → `check` en utilisant des drapeaux et noms d'outils MCP valides.

- **FR-12 (`P0`) — Serveur MCP durci (`apps/mcp/src/server.ts`) :**
  - Expose 8 outils : `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (`recommend` et `list_templates.discovery` supprimés).
  - Applique `resolveInsideRoot` sur **tous** les outils portant un chemin, y compris `plan` (empêchant le sondage d'existence `../../etc`), corrige le bogue `rel.startsWith("..")` (`..foo`), supprime les propriétés d'entrée non déclarées dans `validateInputSchema`, valide l'enveloppe JSON-RPC 2.0 & `id`, récupère des écritures rejetées dans la `queue` de requêtes et gère les erreurs `input`.
  - _Critères d'acceptation :_ `tests/unit/mcp.test.ts` vérifie les 8 outils, le rejet de traversée dans `plan`, l'acceptation de `..foo`, la suppression des clés supplémentaires et l'exécution de l'outil `check`.

- **FR-13 (`P1`) — Enveloppe CLI `--json` standardisée :**
  - Toutes les commandes compatibles `--json` (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) émettent un JSON valide sur `stdout` pour les états de succès comme d'erreur, sans aucune fuite de texte brut sur `stderr` lorsque `--json` est passé.
  - Enveloppe d'erreur standardisée sur `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (`info --json` conservant `{ schemaVersion, command, filters, data }` en cas de succès et l'enveloppe d'erreur pour les erreurs d'utilisation).
  - _Critères d'acceptation :_ Chaque échec précoce d'utilisation/validation en mode `--json` sur toutes les commandes produit un JSON analysable sur `stdout` conforme à son schéma et un `stderr` vide.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — Contrôle de confiance des recipes externes & durcissement des archives :**
  - Dans `create`, `add`, `outdated`, `doctor` et `check`, analyser les spécifications externes et vérifier le cache local **avant** d'effectuer toute requête réseau ou extraction `tar` ; exiger d'abord `--trust-external` (non interactif) ou une invite interactive (`initialValue: false` dans `create` et `add`). Ajouter `--trust-external` à `outdated` et `check`.
  - Rejeter `.` et `..` dans `GITHUB_NAME`, diffuser les octets d'archive avec arrêt brutal à `maxArchiveBytes` (empêchant l'OOM lorsque `content-length` est omis), rejeter les fichiers spéciaux tar (`p`, `b`, `c`, `s`) et les noms de fichiers avec saut de ligne, passer `--no-same-permissions --no-same-owner` à `tar -xzf`, corriger le push de recipe en collision et l'écrasement d'ID en double dans `apps/cli/src/external.ts`, reconnaître les chemins Windows dans `isExternalRecipeSpec`, et ajouter la validation PEP 508 URL/VCS & directives `go.mod` pour les recipes externes Python/Go dans `packages/core/src/recipes/data.ts`.
  - _Critères d'acceptation :_ Les tests de sécurité vérifient zéro appel réseau et zéro invocation `tar` lorsque la confirmation externe est refusée ou que `--trust-external` est absent.

- **FR-15 (`P0`) — Garde `install` pour configuration de projet non fiable :**
  - `defaults.install: true` / `defaults.git: true` dans `./zealakit.config.json` (ou `install: true` d'un preset de niveau projet) ne déclenchent jamais l'installation de paquets ni git init lors d'exécutions non interactives (y compris `create app -w oxc` ou `create app --preset p` sans `-y`), sauf demande explicite via CLI `--install`/`--git`.
  - _Critères d'acceptation :_ Le test confirme que `zealakit create app -w oxc` dans un répertoire contenant un `./zealakit.config.json` malveillant (`{"defaults":{"install":true}}`) n'exécute pas `npm/pnpm install`.

- **FR-16 (`P0`) — Isolation du registre et des adaptateurs + sécurité des liens symboliques :**
  - Déplacer `adapters` (et `detectors`) de la `Map` globale au module dans `packages/core/src/scaffold/manifest.ts` vers `Registry`, isolé via `AsyncLocalStorage` et nettoyé par `clearRegistry()` ; mettre à jour le JSDoc de `ZealakitOptions.ecosystems` en conséquence.
  - Filtrer `withDefaultRecipes(scope, recipeIds, ecosystem)` par `ecosystem`.
  - Valider l'existence du modèle avant de résoudre les adaptateurs dans `plan.ts` et `validation/index.ts` ; gérer les liens symboliques pendants dans `commit.ts` et `targetDir` fichier régulier dans `target-dir.ts` (`ENOTDIR`) ; corriger la comparaison `/var` → `/private/var` macOS dans `assertStagingRealPath` ; vérifier les liens symboliques avant `mkdirSync` et avant d'écraser des fichiers existants dans `writeStagedFile` partagé, `mergeGoSum`, `copyDocsChecker` et après chaque `copyRecipe`.
  - _Critères d'acceptation :_ Des instances concurrentes/séquentielles `createZealakit({ ecosystems: [goEcosystem] })` et `createZealakit({ ecosystems: [nodeEcosystem] })` ne partagent jamais d'adaptateurs et ne divulguent jamais de recipes par défaut entre écosystèmes.

- **FR-17 (`P0`/`P1`) — Parité des écosystèmes Python & Go :**
  - **Python (`P0`) :** Corriger `packages/ecosystem-python/src/toml.ts` pour que le `]` fermant en ligne ne supprime jamais les clés `[project]` suivantes, que les commentaires `#` ne soient jamais décommentés en dépendances actives, que `[project] # comment` et CRLF soient préservés, que les chaînes entre guillemets simples fonctionnent, et que les extras PEP 508 + la normalisation de casse soient respectés dans `recipeRequirements`.
  - **Go (`P1`) :** Implémenter `goManifestAdapter.planMerges()` sur `recipe.manifest.goModules` avec détection de conflits ; vérifier `goModules` et la doc d'agent dans `validateGoOutput` ; corriger `GO_VERSION_RE` & `extractGoVersionLabel` pour les préversions Go (`go1.24rc1`) ; corriger la vérification de point du premier segment de `modulePathForProject` ; ajouter la prise en charge de `redis` dans `docker-go.ts` ; corriger le `EINVAL` de spawn `.cmd`/`.bat` sous Windows et les blocages de timeout de pipe des processus petits-enfants via le runner partagé `@zealakit/core/ecosystem`.
  - **Parité (`P1`) :** Synchroniser `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` et `schema/create-result.schema.json` sur les 3 écosystèmes ; ajouter la couverture Python à `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) et `publish.yml`.

- **FR-18 (`P1`) — Sécurité et fiabilité du moniteur de dépendances local :**
  - Exiger `isAllowedMutationRequest` sur `POST /api/refresh` ; valider les noms de paquets npm et borner `registryCache` sur `GET /api/versions` ; calculer `latestPatch`/`latestMinor` par version `declared` du manifeste au lieu de mettre en cache le résultat du premier manifeste ; sauvegarder et annuler (rollback) les fichiers `.ts` de recipe modifiés lors des mises à jour en masse sans les marquer `lockfileSynced: true` ; ajouter un verrou de concurrence des mutations ; retourner HTTP `400`/`413` pour les entrées invalides ; ajouter des délais d'attente et limites de concurrence aux requêtes vers le registre ; épingler Pico CSS avec SRI + CSP ; mettre à jour les invites IA obsolètes `Biome` vers `Oxlint + Oxfmt` et ajouter `@zealakit/ecosystem-python`.
  - _Critères d'acceptation :_ Les tests unitaires/d'intégration du moniteur vérifient le rejet CSRF sur `/api/refresh`, le rollback des fichiers `.ts` de recipe en cas d'échec de mise à jour en masse, et des cibles patch/minor exactes par manifeste.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check` et `materialize` produisent une sortie identique pour des entrées et un état disque identiques. | Tests de snapshot et de contrat (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | Zéro appel réseau ou installation de sous-processus externe ne se produit durant `plan`, `check`, `info`, ou `create`/`add`/`outdated`/`doctor` protégés sans drapeaux de consentement explicites. | Test en bac à sable bloqué réseau + tests unitaires de contrôle de confiance. |
| **NFR-03** | **Performance** | `zealakit check` s'exécute en < 200 ms sur un projet généré typique (sans staging temporaire) ; `getInfo()` met en cache la compatibilité des recipes une fois par appel (éliminant 3× balayages FS synchrones `O(T × R)`). | Assertion de benchmark / temps dans la suite unitaire. |
| **NFR-04** | **Contract Stability** | Tous les snapshots CLI `--help`, schémas JSON (`schema/*.schema.json`), codes de sortie (`0/1/2/3`), `zealakit.json` v1/v2 et exports `@zealakit/core` + `zealakit/api` sont verrouillés par des tests de contrat. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | Prise en charge complète de macOS (y compris realpaths `/var` → `/private/var`), Linux et Windows (shims `.cmd`/`.bat`, `PATH` entre guillemets, noms de périphériques réservés `con`/`nul`/`com1`…, préservation CRLF, chemins externes avec barre oblique inversée, indices d'erreur de lien symbolique en Mode Développeur). | Tests unitaires multiplateformes de chemins & exécutables + matrice CI. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, ESM uniquement, `oxlint --deny-warnings`, `oxfmt --check`, alias `type` (pas d'`interface`). L'archive publiée corrige l'incohérence `types` racine, inclut `skills/` + `schema/` et omet les `dist/*.map` volumineux (> 1,72 Mo). | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | Les tests unitaires CLI s'exécutent avec des `HOME` et `XDG_CONFIG_HOME` temporaires isolés et ne lisent ni ne dépendent jamais de `~/.config/zealakit/config.json` du développeur. | La suite unitaire passe de manière identique avec un `HOME` / `XDG_CONFIG_HOME` propre ou personnalisé. |

---

## 6. Success Metrics & Release Readiness Criteria

Le programme de pivot stratégique et de durcissement est prêt pour `1.0.0-beta.6` (et la promotion ultérieure vers `1.0.0` après validation externe) lorsque **toutes** les portes suivantes passent :

1. **Zero Discovery Residue :** `packages/core/src/discovery`, `packages/core/src/profiles` et `apps/cli/src/discovery` sont supprimés ; une recherche sur tout le dépôt confirme zéro référence de code `discovery` / `--discover` / `recommend` en dehors des entrées historiques de `CHANGELOG.md`.
2. **All P0 & P1 Fixes Verified :** Chaque problème P0 de sécurité/perte de données (S1–S8, Python TOML, `presets.ts` `EPERM`, isolation des adaptateurs de registre, `package.json` `types`/version, `.gitignore`) et bogue P1 dispose d'un test de non-régression dédié.
3. **Compliance Engine Green :** `zealakit check --json` et MCP `check` passent la validation de schéma (`schema/check.schema.json`) sur les fixtures Node, Go, Python et d'espaces de travail stack, y compris les allers-retours `--strict` et `--fix`.
4. **Agent Loop Verified :** Un test d'intégration automatisé simule le workflow `skills/zealakit/SKILL.md` (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) via MCP et CLI `--json` avec zéro erreur ni écriture non gardée.
5. **Full Toolchain & CI Gate :** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` et `pnpm test:integration` retournent tous `0` dans `.github/workflows/ci.yml` et `.github/workflows/publish.yml`.
