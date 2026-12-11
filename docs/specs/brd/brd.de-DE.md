# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**Dokumentstatus:** Implementiert / Historisch (`1.0.0-beta.6` auf `feat/ai-agent-compliance-pivot`)  
**Repository:** `zealakit` (Root-Workspace)  
**Basis-Commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Ziel-Meilensteine:** `1.0.0-beta.6` (Neuausrichtung + Compliance-Engine + P0/P1-Härtung) → `1.0.0` (stabiler Vertrag)  
**Datum:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit arbeitet derzeit als Multi-Ökosystem-Projekt-Scaffolder (Node/TypeScript, Go, Python) auf Recipe-Basis, bestehend aus vier Paketen (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), vier Oberflächen (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 Basis-Templates und 43 zusammensetzbaren Recipes.

Rund 5.300 Codezeilen in `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` und 18 reinen Discovery-Konstantenmodulen implementieren **Project Discovery** — einen deterministischen Fragebogen, eine gewichtete Template-/Recipe-Bewertungs-Engine und einen lokalen Sitzungs-Feedback-Speicher, der ursprünglich entwickelt wurde, um nicht-technischen Nutzern bei der Stack-Auswahl zu helfen.

### 1.2 Why Pivot Now

1. **Redundantes Intent-Matching:** KI-Coding-Agenten (Claude Code, Cursor, Codex, OpenCode) leiten Stack-Entscheidungen bereits direkt aus dem Repository-Kontext und natürlichsprachlichen Anforderungen ab. Die Pflege paralleler Fragebogenbäume, Bewertungsgewichte und Profil-Metadaten innerhalb von Zealakit dupliziert Schlussfolgerungen, die Agenten nativ ausführen, und erzeugt gleichzeitig eine große Angriffs- und Wartungsfläche (`profiles`, `discovery`, `recommend` MCP-Tool, 16 Unit-Test-Suites), die das Hinzufügen neuer Templates und Ökosysteme verlangsamt (beachten Sie, dass Python-Templates derzeit `discoverable: false` setzen und keine Discovery-Abdeckung haben).
2. **Was Agenten und Teams tatsächlich fehlt:** Agenten benötigen **deterministische Ausführung und überprüfbare Struktur**, keinen Empfehlungsassistenten:
   - Strukturierte Kataloginspektion (`info --json`, `list_templates`, `list_recipes`).
   - Verpflichtende Dry-Run-Vorschauen (`plan --json`, `add --dry-run --json`) vor dem Schreiben auf die Festplatte.
   - Einen expliziten, fail-closed **Struktur- und Compliance-Prüfer** (`zealakit check` `[NEW]` + erweitertes `zealakit doctor`), der maschinenlesbare Diagnosen (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) zurückgibt, damit Agenten generierte Projekte in einer deterministischen Schleife überprüfen und selbst korrigieren können (gemäß der Agent-Workflow-Disziplin von `archify`: Skill-geführte Ausführung, strukturierte JSON-Verträge, Planen vor dem Schreiben und automatisierte Strukturverifikation).
   - Einen erstklassigen Consumer-**Zealakit Agent Skill (`SKILL.md`)**, der Agenten den exakten Ablauf inspect → plan → gate → verify → remediate → stop vermittelt.
3. **Härtungsschulden vor `1.0.0`:** Ein vollständiges Codebase-Audit deckte P0/P1-Lücken beim Trust-Gating externer Recipes (Netzwerk-/tar-Ausführung vor Nutzerbestätigung), bei der MCP-`plan`-Pfadbeschränkung, bei der `install: true`-Eskalation in `zealakit.config.json`, bei der Registry-Adapter-Isolation über `createZealakit()`-Instanzen hinweg, bei Python-TOML-Array-/Kommentar-Korruption, bei Sicherheits-/Rollback-Lücken in `monitor/server.ts` sowie bei der Python-CI-/Schema-Parität auf.

### 1.3 Strategic Direction

Neupositionierung von Zealakit als **AI-Agent-First Project Scaffolder & Structure Compliance Tool**, das:

1. **`discovery` vollständig einstellt**, wodurch die Komplexität von `@zealakit/core` und CLI reduziert und eine schnellere Ökosystem-Parität (Node, Go, Python) ermöglicht wird.
2. **Strukturelle Compliance zu einer Kernfähigkeit des Produkts erhebt** – über `zealakit check` `[NEW]`, das erweiterte `zealakit doctor` und MCP `check` `[NEW]`.
3. **Einen erstklassigen Consumer Agent Skill ausliefert** (`skills/zealakit/SKILL.md` `[NEW]`), begleitet von gehärteten MCP-Tools und standardisierten `--json`-Verträgen.
4. **100 % der manuellen menschlichen CLI-Ergonomie bewahrt** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), alle 14 `templates/`, alle 43 `recipes/` und das gesamte generierte Projekt-Agent-Scaffolding (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Kontext:** Wird in einem leeren Verzeichnis oder einem bestehenden Zealakit-Projekt über `zealakit mcp` oder Shell-CLI (`--json`) aufgerufen, geleitet durch `skills/zealakit/SKILL.md` `[NEW]`.
- **Ablauf:**
  1. **Inspect:** Liest `zealakit.json` (bei Änderungen an einem bestehenden Projekt) oder fragt `list_templates` / `list_recipes` (MCP) bzw. `zealakit info --json` (CLI) ab, um gültige Template-IDs, Recipe-IDs, Inkompatibilitäten und `dependsOn`-Ketten zu ermitteln.
  2. **Plan (verpflichtender Dry-Run):** Führt `plan` (MCP) oder `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` aus und prüft `blockers`, `warnings`, `files`, `packageChanges` sowie `changes` (`conflict`-Diffs).
  3. **Gate & Execute:** Fährt nur dann mit `create` (mit `confirm: true`) oder `add` (mit `dryRun: false`) fort, wenn `blockers` leer ist und die Nutzerabsicht bestätigt wurde. Übergibt niemals `--trust-external` oder `--overwrite-files` ohne ausdrückliche Zustimmung des Nutzers.
  4. **Verify:** Führt `check` (MCP) oder `zealakit check --json` (zuzüglich `outdated --json` bei bestehenden Projekten) aus, um Layout, Agent-Dokumente, `.cursor`-Symlink, Recipe-Dateien, Manifest-Abgleich und `.env`-Schlüssel zu prüfen.
  5. **Targeted Remediate:** Führt `zealakit check --fix --json` (oder MCP `check` mit `fix: true`) für Elemente mit `autoFixable: true` aus oder wendet `fixHint`-Änderungen an `path` an und führt anschließend `check --json` erneut aus.
  6. **Stop:** Hält nach maximal 2 Behebungsschleifen, bei ungelösten `blockers`, bei einem unsauberen Git-Baum, der `add` blockiert, oder bei Konflikten in nutzereditierten Dateien, die eine menschliche Entscheidung erfordern.

### 2.2 Persona 2 — Human Developer

- **Kontext:** Führt `zealakit` interaktiv im Terminal oder über Shell-Flags/Skripte aus.
- **Ablauf:**
  1. Führt `zealakit create my-app` aus und gelangt direkt zur `@clack/prompts`-Template-/Recipe-Auswahl (ohne Discovery-Modus-Auswahl).
  2. Oder führt deterministische Flag-basierte Abläufe aus: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api` oder externe Recipes (`-w ./local-recipe` / `-w github:org/repo`).
  3. Wartet Projekte dauerhaft mit `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` und `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Kontext:** Standardisiert Multi-Repo- oder Multi-App-Workspace-Architekturen, KI-Agent-Skills und Abhängigkeitsaktualität im gesamten Team.
- **Ablauf:**
  1. Fügt `zealakit check --strict --json` in CI/PR-Pipelines hinzu, sodass Abweichungen in `AGENTS.md`, `.agents/skills/*`, `.cursor`-Symlinks, erforderlichen Recipe-Dateien, Skripten oder `.env.example`-Schlüsseln den Build mit umsetzbaren Diagnosen fehlschlagen lassen.
  2. Erstellt gemeinsam genutzte Unternehmens-Presets (`./zealakit.config.json`) und deklarative externe Recipes (`recipe.json`, validiert über `zealakit recipe validate`).
  3. Pflegt Kit-Abhängigkeiten intern mit `pnpm monitor` (`monitor/server.ts`) und nutzt `zealakit/api` in internen Entwicklerportalen oder Automatisierungsskripten.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **100 % behalten** | Alle 14 Templates (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) und alle 43 Recipes (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **Behalten & härten** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents` Symlink, `scaffold/agent-entry.md`-Injektion, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **Behalten & aktualisieren** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **Behalten & angleichen** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **Behalten** | `create` (interaktiv, Flags, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **Hinzufügen (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, MCP-`check`-Tool, strukturierte Diagnosen `zealakit.project.check()`, erweitertes `doctor`. |
| **Consumer Agent Skill** | **Hinzufügen (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, Umbenennung des Kit-Maintainer-Skills `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **Aktualisieren** | Trust-Gates für externe Recipes, Archiv-/Cache-/Python-/Go-Validierung, MCP-Pfadbeschränkung & Schema-Bereinigung, Config-`install`-Schutz, isolierte Registry-Adapter, Python-TOML-Parser/-Editor, `monitor/`-Sicherheit & -Rollback, Python-CI-/Schema-Parität. |

### 3.2 Out-of-Scope / Non-Goals

- **Absichtsfragebögen oder Stack-Scoring-Engines:** Zealakit stellt keine nicht-technischen Produktfragen und bewertet Stacks nicht anhand gewichteter Heuristiken.
- **Codegenerierung von Anwendungs-Geschäftslogik auf AST-Ebene:** Recipes wenden Overlays, Manifest-Merges und deterministische Dateitransformationen an; Zealakit generiert keine Domänenmodelle, Routen oder CRUD-Handler aus Schemas.
- **Remote-Telemetrie oder Cloud-Analytik:** Es werden keine Nutzungsdaten, Feedback-Metriken oder Projektinhalte über das Netzwerk gesendet.
- **Beliebiges Linting von Nicht-Zealakit-Repos:** `zealakit check` prüft Repositories, die durch `zealakit.json` (v1) oder `zealakit-stack.json` (v2) gesteuert werden; bei Verzeichnissen ohne Manifest meldet es sauber `isZealakitProject: false` (während `zealakit doctor` weiterhin den lokalen Node-/Go-/Python-Laufzeitzustand meldet).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | KI-Agenten wählen Templates/Recipes direkt aus; entfernt ~5,3k LOC & Startup-Profil-Kopplung. | `zealakit info --json` / `zealakit/api` `metadata.*` + Agent-Reasoning gemäß `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 Konstantendateien in `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Wurden nur vom Discovery-Fragebogen, Scoring und `info`-Discovery-Filtern genutzt. | Beibehaltene Konstanten: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` bei `create`/`info`, `zealakit discovery` | Interaktives `create` geht direkt zu manuellen Template-/Recipe-Prompts; CLI-Feedback-Store nicht mehr nötig. | `zealakit create` (interaktiv/Flags) und `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | Ohne `profiles/` haben `capabilities` und `projectTypes` keine Quelle der Wahrheit; erhöht `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | Entfernt redundante zustandsbehaftete/zustandslose Empfehlungs-API; behält `ScaffoldValidationError` & `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 Unit-Testdateien | Tote Vertragsartefakte nach Entfernung von Discovery. | `schema/check.schema.json` `[NEW]` und aktualisierte `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`. |

> **Ausdrücklicher Erhaltungshinweis:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, die `monitor/`-Manifest-Erkennung (`discoverManifests`) und manuelle Prompt-UI-Hinweise (`hint: "Recommended"` in `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) sind **nicht** Teil von Project Discovery und bleiben unverändert erhalten.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — Direktes manuelles & Flag-basiertes `create`:**
  - `zealakit create` im interaktiven Modus wechselt direkt zur manuellen `@clack/prompts`-Template-/Recipe-Auswahl ohne Discovery-Modus-Auswahl.
  - Der nicht-interaktive Modus unterstützt `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json` und `-y/--yes`.
  - _Akzeptanzkriterien:_ Die Ausführung von `zealakit create --discover` beendet mit `ExitCode.USAGE` (`2`) und verweist auf `zealakit create`; alle nicht-Discovery-bezogenen `create`-Unit-, Scaffold- und `create --json`-Vertragstests bestehen.

- **FR-02 (`P0`) — Inkrementelles `add` & Multi-App-`stack`-Scaffolding:**
  - `zealakit add <recipes...>` berechnet Diffs gegen eine saubere Baseline + Ziel-Stage, bewahrt standardmäßig nutzereditierte Dateien (mit Ausgabe von Unified-Diffs), unterstützt `--overwrite-files` (mit Backups), `--dry-run`, `--json`, `--force` (unsauberer Git-Baum) und `--app <name>` für Stack-Workspaces.
  - `zealakit create <name> --stack <spec>` generiert Multi-App-Workspaces mit Root-`zealakit.json` (`schemaVersion: 2`).
  - _Akzeptanzkriterien:_ `create --stack ... --json` erbt aufgelöste Config-Defaults und `yes: true` und schreibt gültiges JSON gemäß `schema/stack-result.schema.json`; `applyAddPlan` umschließt Rollback-Wiederherstellungen mit `try/catch`, sodass partielle Wiederherstellungsfehler niemals ursprüngliche Fehler verdecken.

- **FR-03 (`P1`) — Geschichtete `preset`- & externe `recipe`-Workflows:**
  - `zealakit preset list/save/remove` unterstützt geschichtete Konfiguration über Benutzerkonfiguration (`$XDG_CONFIG_HOME/zealakit/config.json`) und `./zealakit.config.json`.
  - `zealakit recipe init` unterstützt `--ecosystem <node|go|python>` (lehnt ungültige Werte ab, statt stillschweigend auf `node` zurückzufallen), und `zealakit recipe validate` validiert `recipe.json` gegen Node-, Go- und Python-Regeln.
  - _Akzeptanzkriterien:_ `readConfigFile` unterscheidet Dateisystem-Berechtigungsfehler (`EPERM`/`EACCES`) von ungültigem JSON; `removePreset` löscht das veraltete `presets.json` erst nach erfolgreichem `writeUserPresets`; sowohl `defaults.packageManager` als auch `defaults.pm` werden akzeptiert.

- **FR-04 (`P1`) — Verschlankte Katalog-Metadaten (`info` v5):**
  - `zealakit info` / `getInfo()` gibt Ökosysteme, Scopes, UI-Frameworks, Recipe-Kategorien, Templates, Recipes und Kompatibilitätsregeln unter `INFO_SCHEMA_VERSION = 5` zurück, ohne Discovery-Profile, `projectTypes` und `capabilities`.
  - `getInfo()` cacht `checkRecipeCompatibility` pro Aufruf, statt 3× synchrone `O(T × R)`-Dateisystemdurchläufe zu wiederholen.
  - _Akzeptanzkriterien:_ `zealakit info --json` validiert sauber gegen das aktualisierte `schema/info.schema.json`; `zealakit info --discover`, `--project-type` und `--capability` schlagen sauber mit `ExitCode.USAGE` (`2`) fehl.

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Integrität des Template- & Recipe-Katalogs:**
  - Alle 14 Templates (`node`, `go`, `python`), 43 Recipes, `overlays/<overlayId>/`, `srcDir`-Folding (z. B. Nuxt `app/`) und `scripts/sync-shared-skills.ts` (`repo-docs`) arbeiten nach der Entfernung von Discovery identisch weiter.
  - _Akzeptanzkriterien:_ `pnpm check:skills` besteht; `inventory.ts`, `copy.ts` und Strukturprüfungen teilen sich eine einzige konsistente Regel für `_gitignore` (Root und verschachtelt) sowie `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Zuverlässige Agent-Dokumente & Transformations-Engine:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) verarbeitet CRLF-Zeilenenden und `$`-Muster (`$&`, `$$`, `$1`) innerhalb von `agent-entry.md` ohne Korruption oder stillen Verlust.
  - `stringifyJsonDocument` gibt gültiges JSON aus, wenn Objekte oder Arrays `undefined` enthalten.
  - _Akzeptanzkriterien:_ Unit-Tests verifizieren die CRLF-`AGENTS.md`-Injektion, die wörtliche Erhaltung von `$&`/`$1` in `agent-entry.md` und gültige JSON-Ausgabe für `undefined`-Eigenschaften/-Elemente.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Deterministische Struktur- & Compliance-Engine (`zealakit check` `[NEW]`):**
  - Stellt den CLI-Befehl `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) und die Core-Engine (`packages/core/src/project/check.ts` `[NEW]`, bereitgestellt über `zealakit.project.check()`) bereit.
  - Bewertet die Compliance anhand von `zealakit.json` (v1) oder `zealakit-stack.json` (v2) sowie Template-/Recipe-Metadaten über fünf Kategorien hinweg:
    1. **`manifest`:** Gültigkeit von `zealakit.json` / `zealakit-stack.json`, bekannte Template-/Recipe-IDs, Aktualität der Kit-Version, SHA-Pinning externer Recipes.
    2. **`layout`:** Abwesenheit geleakter Kit-Metaverzeichnisse (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), Einhaltung des `srcDir`-Foldings (kein verwaistes `src/` bei `nuxt`), Vorhandensein von Template-/Recipe-Dateien (Normalisierung `_gitignore` → `.gitignore`), keine Symlinks, die aus dem Projekt-Realpath ausbrechen, sowie optionale deklarative `StructureRuleSet`, die am Template/Recipe deklariert sind.
    3. **`agent-skills`:** Gültigkeit des `.agents/`-Verzeichnisses, relativer `.cursor`-Symlink, der wörtlich auf `.agents` im Root zeigt, Vorhandensein von `AGENTS.md`/`CLAUDE.md`, Vorhandensein des Inhalts von `scaffold/agent-entry.md` jedes angewendeten Recipes innerhalb von `AGENTS.md`/`CLAUDE.md`, Vorhandensein von `.agents/skills/<name>/SKILL.md` jedes Templates/Recipes sowie `repo-docs`-Profil + `scripts/check-docs.mjs`, wenn `docs`/`docs-go`/`docs-python` angewendet wird.
    4. **`dependencies`:** Vorhandensein der Manifest-Datei (`package.json`, `go.mod`, `pyproject.toml`), deklarierter Pakete/Module und Skripte, die von angewendeten Recipes benötigt werden, sowie Installationsstatus (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** Vorhandensein von `.env.example` (wenn Recipes Env-Abschnitte ausgeben), Existenzprüfung von `.env` und Schlüsselparität zwischen `.env.example` und `.env`.
  - _Akzeptanzkriterien:_ Läuft schreibgeschützt und offline in < 200 ms auf typischen Projekten ohne Staging einer temporären Kopie; wirft niemals Exceptions bei unlesbaren Dateien oder fehlerhaften Manifesten; unterstützt Stack-Workspaces (`--app <name>` oder alle Mitglieder).

- **FR-08 (`P0`) — Umsetzbarer `StructureDiagnostic`-JSON-Vertrag & `--strict`-Modus:**
  - `zealakit check --json` gibt einen Schema-validierten Umschlag (`schema/check.schema.json` `[NEW]`) mit `summary` (`errors`, `warnings`, `info`, `autoFixable`) und `diagnostics: StructureDiagnostic[]` aus, wobei jedes Element `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` und `autoFixable` enthält.
  - Exit-Codes: `0` bei null `error`-Diagnosen (und null `warn`-Diagnosen unter `--strict`); `3` wenn ein `error` existiert (oder ein `warn` unter `--strict`); `2` für Nutzungsfehler; `1` für interne Fehler.
  - _Akzeptanzkriterien:_ Validiert gegen `schema/check.schema.json` `[NEW]` für Node-, Go-, Python- und Stack-Fixtures in `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Sichere strukturelle Auto-Behebung (`--fix`):**
  - `zealakit check --fix` repariert strikt strukturelle Defekte mit `autoFixable: true`: Neuerstellung von `.cursor -> .agents`-Symlinks, Wiedereinfügen fehlender `agent-entry.md`-Abschnitte in `AGENTS.md`/`CLAUDE.md`, Wiederherstellen fehlender `.agents/skills/*`-Dateien aus dem Kit und Kopieren fehlender `scripts/check-docs.mjs`.
  - `--fix` überschreibt niemals Benutzer-Quellcode, `.env` oder `package.json`/`go.mod`/`pyproject.toml` und lehnt unsaubere Git-Bäume ab, sofern nicht `--force` übergeben wird.
  - _Akzeptanzkriterien:_ Gibt `appliedFixes` in der JSON-Ausgabe zurück und bewertet Diagnosen nach Anwendung der Korrekturen sauber neu.

- **FR-10 (`P1`) — Erweitertes `zealakit doctor`:**
  - Integriert vollständige Runtime-/Toolchain-Verifikation (Behebung der Node-Semver-Minor/Patch-Prüfung in `apps/cli/src/doctor.ts:55-64`, Go `detectGoEnvironment` und erweitertes Python `detectPythonEnvironment`) mit dem neuen Struktur-Compliance-Bericht (`project` / `stack`-Diagnosen).
  - _Akzeptanzkriterien:_ `schema/doctor.schema.json` modelliert `python`, `stack` und Projekt-Compliance-Diagnosen präzise; `doctor --json` besteht die Schema-Validierung über alle 3 Ökosysteme hinweg.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Consumer Zealakit Agent Skill (`skills/zealakit/SKILL.md` `[NEW]`):**
  - Bestehenden Maintainer-Skill `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` umbenennen, um Namens-/Zweckmehrdeutigkeiten zu beseitigen.
  - Consumer-Skill `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` erstellen, ausgeliefert im veröffentlichten `zealakit`-npm-Paket (`"skills"` in `package.json:files`), der die Agent-Betriebsschleife dokumentiert: Schritt 0 Pre-Flight-Versionsprüfung & Upgrade → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Stoppbedingungen.
  - `zealakit skill install [--dir <path>]` `[NEW]` bereitstellen (und optional während scaffold/check in `.agents/skills/zealakit/` installieren), damit Projekte und Agent-Harnesses den Skill lokal installieren/synchronisieren können.
  - _Akzeptanzkriterien:_ Der Skill besteht `repo-docs`-Stil-/Linkprüfungen; ein Agent, der ausschließlich nach `SKILL.md`-Anweisungen arbeitet, schließt eine `plan` → `create` → `add` → `check`-Schleife mit gültigen Flags und MCP-Tool-Namen ab.

- **FR-12 (`P0`) — Gehärteter MCP-Server (`apps/mcp/src/server.ts`):**
  - Stellt 8 Tools bereit: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (`recommend` und `list_templates.discovery` entfernt).
  - Erzwingt `resolveInsideRoot` bei **allen** pfadführenden Tools einschließlich `plan` (verhindert `../../etc`-Existenzsondierung), behebt den `rel.startsWith("..")`-Bug (`..foo`), entfernt nicht deklarierte Eingabeeigenschaften in `validateInputSchema`, validiert JSON-RPC-2.0-Umschlag & `id`, erholt sich von abgelehnten Schreibvorgängen in der Request-`queue` und behandelt `input`-Fehler.
  - _Akzeptanzkriterien:_ `tests/unit/mcp.test.ts` verifiziert alle 8 Tools, `plan`-Traversal-Ablehnung, `..foo`-Akzeptanz, Entfernen zusätzlicher Schlüssel und die Ausführung des `check`-Tools.

- **FR-13 (`P1`) — Standardisierter CLI-`--json`-Umschlag:**
  - Alle `--json`-fähigen Befehle (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) geben gültiges JSON auf `stdout` sowohl für Erfolgs- als auch für Fehlerzustände aus, ohne Klartext-Lecks auf `stderr`, wenn `--json` übergeben wird.
  - Fehlerumschlag standardisiert auf `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (wobei `info --json` bei Erfolg `{ schemaVersion, command, filters, data }` und bei Nutzungsfehlern den Fehlerumschlag verwendet).
  - _Akzeptanzkriterien:_ Jeder frühe Nutzungs-/Validierungsfehler im `--json`-Modus über alle Befehle hinweg erzeugt parsbares JSON auf `stdout`, das seinem Schema entspricht, und ein leeres `stderr`.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — Trust-Gating externer Recipes & Archiv-Härtung:**
  - In `create`, `add`, `outdated`, `doctor` und `check` externe Spezifikationen parsen und lokalen Cache prüfen, **bevor** ein Netzwerkabruf oder eine `tar`-Extraktion stattfindet; zuerst `--trust-external` (nicht-interaktiv) oder eine interaktive Bestätigung (`initialValue: false` sowohl in `create` als auch in `add`) verlangen. `--trust-external` zu `outdated` und `check` hinzufügen.
  - `.` und `..` in `GITHUB_NAME` ablehnen, Archiv-Bytes mit hartem Abbruch bei `maxArchiveBytes` streamen (verhindert OOM bei fehlendem `content-length`), spezielle tar-Dateien (`p`, `b`, `c`, `s`) und Dateinamen mit Zeilenumbruch ablehnen, `--no-same-permissions --no-same-owner` an `tar -xzf` übergeben, kollidierenden Recipe-Push & Überschreiben doppelter IDs in `apps/cli/src/external.ts` beheben, Windows-Pfade in `isExternalRecipeSpec` erkennen und PEP-508-URL/VCS- & `go.mod`-Direktiven-Validierung für externe Python-/Go-Recipes in `packages/core/src/recipes/data.ts` hinzufügen.
  - _Akzeptanzkriterien:_ Sicherheitstests verifizieren null Netzwerkaufrufe und null `tar`-Aufrufe, wenn die externe Bestätigung abgelehnt wird oder `--trust-external` fehlt.

- **FR-15 (`P0`) — Schutz vor `install` in nicht vertrauenswürdiger Projekt-Config:**
  - `defaults.install: true` / `defaults.git: true` in `./zealakit.config.json` (oder projektweites Preset `install: true`) lösen in nicht-interaktiven Läufen (einschließlich `create app -w oxc` oder `create app --preset p` ohne `-y`) niemals Paketinstallationen oder `git init` aus, sofern nicht ausdrücklich über CLI `--install`/`--git` angefordert.
  - _Akzeptanzkriterien:_ Test bestätigt, dass `zealakit create app -w oxc` in einem Verzeichnis mit bösartiger `./zealakit.config.json` (`{"defaults":{"install":true}}`) kein `npm/pnpm install` ausführt.

- **FR-16 (`P0`) — Registry- & Adapter-Isolation + Symlink-Sicherheit:**
  - `adapters` (und `detectors`) aus der modulglobalen `Map` in `packages/core/src/scaffold/manifest.ts` in `Registry` verschieben, isoliert über `AsyncLocalStorage` und geleert durch `clearRegistry()`; JSDoc von `ZealakitOptions.ecosystems` entsprechend aktualisieren.
  - `withDefaultRecipes(scope, recipeIds, ecosystem)` nach `ecosystem` filtern.
  - Template-Existenz vor dem Auflösen von Adaptern in `plan.ts` und `validation/index.ts` validieren; hängende Symlinks in `commit.ts` und reguläre Datei `targetDir` in `target-dir.ts` (`ENOTDIR`) behandeln; macOS-`/var`-→-`/private/var`-Vergleich in `assertStagingRealPath` korrigieren; Symlinks vor `mkdirSync` und vor dem Überschreiben bestehender Dateien im gemeinsamen `writeStagedFile`, `mergeGoSum`, `copyDocsChecker` sowie nach jedem `copyRecipe` prüfen.
  - _Akzeptanzkriterien:_ Gleichzeitige/sequentielle Instanzen von `createZealakit({ ecosystems: [goEcosystem] })` und `createZealakit({ ecosystems: [nodeEcosystem] })` teilen niemals Adapter oder leaken Standard-Recipes über Ökosysteme hinweg.

- **FR-17 (`P0`/`P1`) — Python- & Go-Ökosystem-Parität:**
  - **Python (`P0`):** `packages/ecosystem-python/src/toml.ts` korrigieren, sodass ein schließendes Inline-`]` niemals nachfolgende `[project]`-Schlüssel löscht, `#`-Kommentare niemals in aktive Abhängigkeiten entkommentiert werden, `[project] # comment` und CRLF erhalten bleiben, einfach zitierte Strings funktionieren und PEP-508-Extras + Groß-/Kleinschreibungsnormalisierung in `recipeRequirements` berücksichtigt werden.
  - **Go (`P1`):** `goManifestAdapter.planMerges()` über `recipe.manifest.goModules` mit Konflikterkennung implementieren; `goModules` und Agent-Dokumente in `validateGoOutput` verifizieren; `GO_VERSION_RE` & `extractGoVersionLabel` für Go-Vorabversionen (`go1.24rc1`) korrigieren; Punktprüfung im ersten Segment von `modulePathForProject` korrigieren; `redis`-Unterstützung in `docker-go.ts` hinzufügen; Windows-`.cmd`/`.bat`-Spawn-`EINVAL` und Grandchild-Pipe-Timeout-Hänger über den gemeinsamen `@zealakit/core/ecosystem`-Runner beheben.
  - **Parität (`P1`):** `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` und `schema/create-result.schema.json` über alle 3 Ökosysteme hinweg synchronisieren; Python-Abdeckung zu `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) und `publish.yml` hinzufügen.

- **FR-18 (`P1`) — Sicherheit & Zuverlässigkeit des lokalen Dependency-Monitors:**
  - `isAllowedMutationRequest` bei `POST /api/refresh` verlangen; npm-Paketnamen validieren und `registryCache` bei `GET /api/versions` begrenzen; `latestPatch`/`latestMinor` pro Manifest-`declared`-Version berechnen, statt das Ergebnis des ersten Manifests zu cachen; geänderte Recipe-`.ts`-Dateien bei Massenaktualisierungen sichern und zurückrollen, ohne sie als `lockfileSynced: true` zu markieren; Mutations-Concurrency-Lock hinzufügen; HTTP `400`/`413` für ungültige Eingaben zurückgeben; Timeouts und Parallelitätslimits für Registry-Abrufe hinzufügen; Pico CSS mit SRI + CSP pinnen; veraltete `Biome`-KI-Prompts auf `Oxlint + Oxfmt` aktualisieren und `@zealakit/ecosystem-python` hinzufügen.
  - _Akzeptanzkriterien:_ Monitor-Unit-/Integrationstests verifizieren die CSRF-Ablehnung auf `/api/refresh`, das Rollback von Recipe-`.ts`-Dateien bei fehlgeschlagener Massenaktualisierung sowie präzise Patch-/Minor-Ziele pro Manifest.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check` und `materialize` erzeugen identische Ausgaben für identische Eingaben und Festplattenzustände. | Snapshot- & Vertragstests (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | Während `plan`, `check`, `info` oder geschütztem `create`/`add`/`outdated`/`doctor` ohne explizite Zustimmungs-Flags erfolgen null Netzwerkaufrufe oder externe Subprozess-Installationen. | Netzwerkblockierter Sandbox-Test + Trust-Gate-Unit-Tests. |
| **NFR-03** | **Performance** | `zealakit check` läuft in < 200 ms auf einem typischen generierten Projekt (ohne temporäres Staging); `getInfo()` cacht die Recipe-Kompatibilität einmal pro Aufruf (beseitigt 3× synchrone `O(T × R)`-FS-Durchläufe). | Benchmark- / Timing-Assertion in der Unit-Suite. |
| **NFR-04** | **Contract Stability** | Alle CLI-`--help`-Snapshots, JSON-Schemas (`schema/*.schema.json`), Exit-Codes (`0/1/2/3`), `zealakit.json` v1/v2 und `@zealakit/core` + `zealakit/api` Exporte sind durch Vertragstests gesichert. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | Volle Unterstützung für macOS (einschließlich `/var` → `/private/var` Realpaths), Linux und Windows (`.cmd`/`.bat`-Shims, zitierter `PATH`, reservierte Gerätenamen `con`/`nul`/`com1`…, CRLF-Erhaltung, Backslash-Pfade für externe Quellen, Developer-Mode-Symlink-Fehlerhinweise). | Plattformübergreifende Pfad- & Executable-Unit-Tests + CI-Matrix. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, nur ESM, `oxlint --deny-warnings`, `oxfmt --check`, `type`-Aliase (kein `interface`). Veröffentlichter Tarball behebt Root-`types`-Konflikt, enthält `skills/` + `schema/` und lässt aufgeblähte `dist/*.map` (> 1,72 MB) weg. | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | CLI-Unit-Tests laufen mit isolierten temporären `HOME` und `XDG_CONFIG_HOME` und lesen oder hängen niemals von `~/.config/zealakit/config.json` des Entwicklers ab. | Unit-Suite besteht identisch mit sauberem oder benutzerdefiniertem `HOME` / `XDG_CONFIG_HOME`. |

---

## 6. Success Metrics & Release Readiness Criteria

Das Programm zur strategischen Neuausrichtung und Härtung ist bereit für `1.0.0-beta.6` (und die anschließende Hochstufung auf `1.0.0` nach externer Erprobung), wenn **alle** folgenden Gates bestanden sind:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles` und `apps/cli/src/discovery` sind gelöscht; eine repo-weite Suche bestätigt null `discovery`- / `--discover`- / `recommend`-Code-Referenzen außerhalb historischer `CHANGELOG.md`-Einträge.
2. **All P0 & P1 Fixes Verified:** Jedes P0-Sicherheits-/Datenverlustproblem (S1–S8, Python TOML, `presets.ts` `EPERM`, Registry-Adapter-Isolation, `package.json` `types`/Version, `.gitignore`) und jeder P1-Bug verfügt über einen dedizierten Regressionstest.
3. **Compliance Engine Green:** `zealakit check --json` und MCP `check` bestehen die Schema-Validierung (`schema/check.schema.json`) über Node-, Go-, Python- und Stack-Workspace-Fixtures hinweg, einschließlich `--strict`- und `--fix`-Roundtrips.
4. **Agent Loop Verified:** Ein automatisierter Integrationstest simuliert den `skills/zealakit/SKILL.md`-Workflow (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) über MCP und CLI `--json` mit null Fehlern und null ungeschützten Schreibvorgängen.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` und `pnpm test:integration` enden alle mit `0` in `.github/workflows/ci.yml` und `.github/workflows/publish.yml`.
