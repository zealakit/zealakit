# Zealakit-CLI-Referenz

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Vollständige Befehlsreferenz, Konfigurationsregeln und Exit-Codes für `zealakit` (`v1.0.0-beta.13`).

## Anforderungen

- **Node.js 22.12+** für die CLI (das template `nuxt` erfordert Node.js 22.22+).
- **Optionale Ökosystem-Toolchains:** Go 1.22+ · Python 3.11+ & [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust für native `bloom`-Builds.

## Befehlsübersicht

| Gruppe                        | Befehle                                          |
| ----------------------------- | ------------------------------------------------ |
| Projektgerüst                 | `create`, `add`, `recipe`                        |
| Audit & Wartung               | `check`, `deps`, `outdated`, `doctor`            |
| Analyse & Workflow            | `analyze`, `plan`, `review`, `workflow`          |
| Satelliten & Setup            | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, Tools & Integrationen | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## Projektgerüst

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| Option | Beschreibung |
| --- | --- |
| `-t, --template <id>` | Basis-template-ID (Standard: `vite-react`) |
| `-w, --with <recipes>` | Kommagetrennte recipe-IDs (z. B. `oxc,zustand`) |
| `--ui <recipe>` | UI-Bibliotheks-recipe-ID (oder `none`; z. B. enthält `react-native-reusables` `nativewind`) |
| `--styling <recipe>` | Styling-recipe-ID (oder `none`) |
| `-y, --yes` | Nicht interaktiv; lehnt nicht leere Ziele ab (braucht einen Projektnamen) |
| `--force` | Ein nicht leeres Zielverzeichnis überschreiben |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` oder `bun` (Monorepos verwenden standardmäßig `pnpm`) |
| `--install` / `--no-install` | Abhängigkeitsinstallation ausführen (`go mod tidy` / `uv sync`); aus mit `-y`, außer bei `--install` |
| `--git` / `--no-git` | `git init` und ersten Commit ausführen; aus mit `-y`, außer bei `--git` |
| `--no-manifest` | Schreiben von `zealakit.json` überspringen |
| `--config <file>` | `defaults` aus einer expliziten JSON-Datei laden |
| `--stack <members>` | Multi-App-Topologie (z. B. `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (Standard, Node-Workspace) oder `polyrepo` (Ökosystem-übergreifende Schwester-Repos) |
| `--turbo` | opt-in für Turborepo (`turbo.json`) bei Monorepos |
| `--in-place` / `--here` | In das aktuelle Verzeichnis statt nach `<project-name>/` scaffolden |
| `--trust-external` | Abruf externer path/`github:`-recipes nicht interaktiv erlauben |
| `--dry-run` | Vorschau ohne Schreiben (`0` bereit, `3` blockiert) |
| `--json` | Ein JSON-Umschlag auf stdout mit leerem stderr ausgeben (erfordert `-y`, `-w`, `--ui`, `--styling`, `--dry-run` oder `--stack`) |
| `-h, --help` / `-V, --version` | Hilfe oder Version anzeigen |

**Verhalten:** Namen folgen npm-Regeln (Kleinbuchstaben, keine Leerzeichen). Konfliktierende oder ungültige recipes scheitern vor jedem Schreibvorgang. Die Ausgabe wird in einem temporären Verzeichnis bereitgestellt, validiert und dann atomar übernommen.

### `zealakit add <recipes...> [options]`

recipes zu einem bestehenden Projekt hinzufügen (erfordert `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

Bearbeitete Dateien werden nie stillschweigend überschrieben — Konflikte melden Patches zur manuellen Anwendung (oder übergeben Sie `--overwrite-files`). Lehnt einen schmutzigen Git-Tree ohne `--force` ab. Flags: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Datenreine externe recipes verfassen und validieren (kein ausführbarer Code). Siehe [Externe recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md).

`zealakit recipe resolve <intent> --json` wählt ein kompatibles recipe für einen Intent in einem bestehenden Projekt. `fetch-client` kann zu `axios` aufgelöst werden. `relational-storage` kann nur auf einem kompatiblen template zu `drizzle-orm` aufgelöst werden. Zeigen Sie die Vorschau mit `zealakit add <recipe> --dry-run`, bevor Sie anwenden. Der [Funktions-Walkthrough](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.de-DE.md) zeigt die geprüften Contact-Desk-Befehle.

---

## Audit & Wartung

### `zealakit check [dir]`

Offline-Konformitätsaudit über Struktur, `zealakit.json`, Abhängigkeiten, `.env` / nur Schlüssel enthaltendes `.env.example`, Lokalisierungs-Namespaces/LFS (für `scope: game`) und Agent-skills:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

Prüft auch Stack-Workspace-Mitglieder (oder `--app <name>`). Beendet sich mit `0` bei Konformität, mit `3` bei Fehlern oder fehlender `zealakit.json`.

### `zealakit deps`

Schreibgeschütztes, opt-in Abhängigkeitsaudit und gestufte Upgrade-Planung über Node, Go, Python und Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Bearbeitet nie Manifeste/Lockfiles und führt keine Installationen aus; leitet Lifecycle-Skripte und externe Metadaten durch `preInstallGate` und verlangt eine ausdrückliche Benutzerbestätigung vor jedem Upgrade-Befehl.

### `zealakit outdated` & `zealakit doctor`

- **`zealakit outdated`**: Vergleicht deklarierte Bereiche mit dem installierten Kit, ohne Dateien zu bearbeiten (`--cwd`, `--json`).
- **`zealakit doctor`**: Prüft Node/Go/Python (`uv`)-Toolchains; innerhalb eines erzeugten Projekts hängt es Konformitäts-`diagnostics[]`, `.env`-Prüfungen, `.cursor -> .agents` und installierte Abhängigkeiten an. Beendet sich bei Fehler mit `3`.

---

## Analyse & Workflow

Zero-LLM-, Offline-Befehle, die deterministische `--json`- oder `--prompt`-Pakete ausgeben (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Einheitliches Discovery- und Geschäftsanalyse-Paket:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` erstellt fehlende Starter-Artefakte unter `docs/product/`, ohne vorhandene Dateien zu überschreiben.

### `zealakit plan`

Phasenweises Product-Factory-Planpaket (getrennt von `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` legt das Stamm-`docs/product/plan.md` plus `docs/product/plans/01-foundation.md` an.

### `zealakit review`

Offline isoliertes Review, das Sicherheitsprüfungen, Manifest-/Lizenzprüfungen, Doku-/Drift-Inspektion, `zealakit check` und den Git-Zustand kombiniert (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Fail-closed mit Exit `3` bei `P0`-/Sicherheitsblockern. Enthält `resourceBudget`, berechnet aus Host-RAM/CPU.

Artefaktbefehle sind vom Review-Bericht getrennt. Zeigen Sie die Vorschau mit `zealakit review --init-artifacts F-EXPORT --dry-run`, schreiben Sie das Inventar mit demselben Befehl ohne `--dry-run` und führen Sie dann `zealakit review --check-artifacts --feature F-EXPORT` aus. Akzeptieren Sie ein bestandenes Artefakt mit `zealakit review --record-artifact <id>`. Screenshot und Video brauchen außerdem ein menschliches `--approve-creative`. Siehe [Deliverables prüfen](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.de-DE.md).

### `zealakit workflow [spec...]`

Schlanker Orchestrator, der über Software- und Media-/3D-Zweige an `/zlk-*` delegiert, mit einer gemeinsamen `analyze`-Wurzel, Zero-Folder-Defaults (erstellt nie `.zlak-flow/`), `none` für nicht gelistete Schritte und `default model` als Fallback:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

Die Inline-Kurzform akzeptiert `-`, `,`, `;`, `|`, `->` und Zeilenumbrüche austauschbar. Wichtige Flags:

| Option | Beschreibung |
| --- | --- |
| `--spec <text>` | Inline-Kurzform für Schritt/Modell oder Prompt |
| `--branch <mode>` | `software` (Standard), `media` oder `both` |
| `--steps <list>` | Kommagetrennte aktive Schritte (`analyze,design,plan,coding,media,review,commit`), `all` oder `none` |
| `--coder <profile>` / `--model <id>` | Workflow-weite Coder- oder Modellüberschreibung |
| `--step-models <map>` | Modellüberschreibungen pro Schritt (`step=model,step2=model2`) |
| `--review-deep` | Review an `/zlk-review-deep` delegieren |
| `--max-iterations <n>` / `--iteration <n>` | Schleifenobergrenze (Maximum: `5`) und aktuelle Iteration (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Sub-Agent-Obergrenze und Gewichtsstufe (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | Standard `off` (ohne Stopp); `per-step` pausiert nach jedem aktiven Schritt |
| `--approve <gate>` | `commit`, `media-export` oder `step:<step>` freigeben (wiederholbar) |
| `--external-export` / `--user-prompt <text>` | Exportfreigabe verlangen / Prompt-Absicht pro Schritt erkennen |
| `--dry-run` / `--json` / `--prompt` | Vorschau ohne Mutation oder strukturierte Pakete ausgeben |
| `--summary` / `--feature <id>` | Kompakte Funktionsübergabe; beide Flags sind gemeinsam erforderlich. `--json` ohne `--summary` beendet sich mit `2` |

---

## Satelliten & Setup

On-Demand-Satelliten-packs geben eine Bestätigungsaufforderung mit 3 Optionen aus (Exit `3`), wenn sie nicht installiert sind — werden nie automatisch installiert:

- **`zealakit uxui`** — reine Text-UX/UI-Spezifikationen (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — Offline-Spezifikationen, Storyboards, Cue-Sheets & QA (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — 3D-Scene-Hierarchie, PBR/LOD-Budgets & Audit (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — zeigt die bereits installierten packs, fügt dann fehlende packs hinzu und entfernt packs, die nicht mehr ausgewählt sind. `--all` behält jedes pack. `--packs` behält die kommagetrennte Liste. `--packs none` entfernt jedes pack, das setup installiert hat. `--dry-run` gibt den Hinzufügen- und Entfernen-Plan aus und ändert nichts.

---

## Skills, Tools, MCP & Info

### `zealakit skill`

Den gebündelten Router-skill nach `.agents/skills/zealakit/` installieren (verlinkt auf `.cursor -> .agents`) und die 8 opt-in progressiven skills verwalten (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Das gebündelte Host-plugin installieren. `zealakit plugin install` installiert jeden erkannten Host. Ein Hostname installiert einen von `claude`, `codex`, `dsh`, `antigravity` oder `grok`. Führen Sie denselben Befehl erneut aus, um ein installiertes plugin zu aktualisieren. `--force` installiert ein bereits vorhandenes Host-plugin erneut.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse-Katalog)

Opt-in, schreibgeschützte Erkennung kuratierter externer Tools (`graphify`, `archify`, `dify`, `sculta`). Überspringen Sie proaktives Nachschlagen, wenn ein gleichwertiges Tool oder skill aktiv ist, außer wenn es angefordert wird oder die Pre-Install-Sicherheitsschranke läuft:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` sucht nach einem vorhandenen 3D-plugin, skill oder Tool. Wenn eines vorhanden ist, nutzen Sie es. Wenn keines vorhanden ist, schlagen Sie Sculta vor. Zealakit installiert Sculta nicht.

### `zealakit mcp` & `zealakit info`

- **`zealakit mcp --root <dir>`**: Führt den auf die Wurzel begrenzten stdio-MCP-Server aus (`--read-only`, `--allow-network`, `--allow-destructive`). Siehe [MCP-Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md).
- **`zealakit info --json`**: Gibt templates, recipes, Ökosysteme, Kategorien und Kompatibilitätsregeln aus (`schemaVersion: 5`). Filter (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) kombinieren mit AND-Semantik. Übergeben Sie `--protocol --json` für den Status von Satellite Protocol v1.

---

## Konfiguration (`zealakit.json` & Defaults)

Erzeugte Projekte zeichnen `kitVersion`, `template`, `recipes`, `requestedRecipes` und `createdAt` in `zealakit.json` auf (`--no-manifest` überspringt das). CLI-Defaults laden aus `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` oder `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit-Codes

| Code | Bedeutung                                                                      |
| ---- | ------------------------------------------------------------------------------ |
| `0`  | Erfolg oder interaktive Aufforderung abgebrochen                               |
| `1`  | Unerwarteter interner Fehler                                                   |
| `2`  | Ungültige Nutzung (unbekanntes Flag, schlechter Wert, konfliktierende recipes) |
| `3`  | Validierung, Kompatibilität, Sicherheitsschranke oder `check`-Fehler           |

Exit-Codes sind Teil des Stabilitätsvertrags — siehe [Stabilitätsvertrag](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md).
