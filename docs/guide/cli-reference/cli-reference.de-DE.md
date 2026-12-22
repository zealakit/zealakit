# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Vollständige Befehlsreferenz, Konfigurationsregeln und Exit-Codes für `zealakit`.

## Requirements

- **Node.js 22.12+** für die CLI (`nuxt`-Template erfordert Node.js 22.22+).
- **Go 1.22+** für Go-Templates (optional für andere Ökosysteme).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** für Python-Templates (optional für andere Ökosysteme).
- **Rust (`rustup` / `cargo`)** für Rust-Templates und `tauri-shell` (optional für andere Ökosysteme).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Option | Beschreibung |
| --- | --- |
| `-t, --template <id>` | Basis-Template selbst auswählen (Standard: `vite-react`) |
| `-w, --with <recipes>` | Kommagetrennte Recipe-IDs (z. B. `oxc,zustand`) |
| `--ui <recipe>` | Recipe-ID der UI-Bibliothek (oder `none`; z. B. fügt `react-native-reusables` `nativewind` automatisch hinzu) |
| `--styling <recipe>` | Recipe-ID des Styling-Systems (oder `none`; z. B. `nativewind`) |
| `-y, --yes` | Nicht-interaktiv; lehnt ein nicht-leeres Ziel ab (erfordert einen Projektnamen) |
| `--force` | Ein nicht-leeres Zielverzeichnis ohne Rückfrage überschreiben |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` oder `bun` für Installation und nächste Schritte (Standard: erkannt; Monorepos verwenden standardmäßig `pnpm`) |
| `--install` / `--no-install` | Abhängigkeiten nach der Generierung installieren (`go mod tidy` / `uv sync`). Wird interaktiv abgefragt; mit `-y` deaktiviert |
| `--git` / `--no-git` | `git init` und ein initialer Commit. Wird interaktiv abgefragt; mit `-y` deaktiviert |
| `--no-manifest` | Keine `zealakit.json` in das Projekt schreiben |
| `--config <file>` | `defaults` aus einer expliziten JSON-Konfigurationsdatei laden |
| `--stack <members>` | Multi-App-Topologie (z. B. `web=next,api=hono`) |
| `--mode <mode>` | Multi-App-Topologie für `--stack`: `monorepo` (Standard, Node-Workspace) oder `polyrepo` (ökosystemübergreifende Geschwister-Repositories) |
| `--turbo` | Turborepo (`turbo.json`) für Monorepo-Scaffolds aktivieren |
| `--in-place` / `--here` | Im aktuellen Verzeichnis generieren, statt `<project-name>/` zu erstellen |
| `--trust-external` | Externen Pfad-/`github:`-Recipes nicht-interaktiv vertrauen und sie abrufen |
| `--json` | Nur nicht-interaktiv (erfordert `-y`, `-w`, `--ui`, `--styling`, `--dry-run` oder `--stack`): ein JSON-Ergebnis oder `{ ok: false, error }`-Envelope auf stdout, leeres stderr |
| `--dry-run` | Den Plan ohne Schreiben von Dateien anzeigen |
| `-h, --help` | Hilfe anzeigen |
| `-V, --version` | Version anzeigen |

### Rules

- Projektnamen folgen den npm-Namensregeln (Kleinbuchstaben, keine Leerzeichen) und dürfen keine reservierten Windows-/Ökosystem-Modulnamen verwenden.
- Bei vorhandenen nicht-leeren Ordnern wird vor dem Überschreiben gefragt; mit `-y` werden sie abgelehnt, sofern nicht `--force` angegeben ist.
- Ungültige oder widersprüchliche Recipes werden abgelehnt, **bevor** Dateien geschrieben werden.
- Die Generierung erstellt zunächst in einem temporären Verzeichnis, validiert das Ergebnis und übernimmt es dann — ein fehlgeschlagener Lauf hinterlässt kein halb geschriebenes neues Projekt.
- `--dry-run` verwendet dieselbe Auflösung und Validierung wie ein echter Lauf, gibt eine Vorschau aus und beendet sich mit `0`, wenn bereit, oder `3`, wenn blockiert.

---

## `zealakit check`

Prüft Struktur-, Manifest-, Abhängigkeits-, `.env`- / reine Schlüssel-`.env.example`-, i18n-, Layout-Shell- und KI-Agenten-Skill-/Doku-Konformität gegen `zealakit.json` (standardmäßig offline):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Beendet sich mit `0` bei Konformität und `3` bei Konformitätsfehlern oder fehlender `zealakit.json`. Prüft auch jedes Stack-Workspace-Mitglied oder `--app <name>`.

---

## `zealakit skill`

Installiert den mitgelieferten Zealakit-Agent-Skill (`skills/zealakit/SKILL.md` und `reference.md`) nach `.agents/skills/zealakit/` (sowie den Symlink `.cursor -> .agents`) und verwaltet progressive Skills (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

Durchsucht kuratierte externe Entwicklertools (`open-code-review`, `graphify`, `token-economizer`, `ponytail`, `claude-bughunter`, `dify`). Die Erkennung ist strikt **opt-in und schreibgeschützt** (werden niemals automatisch in Host-Harness-Konfigurationen installiert): proaktive Abfragen überspringen, wenn bereits ein vergleichbares Plugin, ein Skill oder eine CLI aktiv ist, sofern nicht explizit angefordert oder die Vorab-Sicherheitsprüfung ausgeführt wird. `guide` führt offline ein **Pre-Install-Sicherheits- und Prompt-Injection-Gate** mit Kennzeichnung nicht vertrauenswürdiger Daten aus, und `upgrade` verfolgt Upstream-Releases über einen lokalen TTL-Cache (`3`/`7`/`30` Tage, Standard `7`) mit Offline-Fallback:

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

Fügt Recipes zu einem bestehenden Projekt hinzu (erfordert `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` generiert mit und ohne die neuen Recipes neu und wendet nur die Differenz an. Von Ihnen bearbeitete Dateien werden niemals stillschweigend überschrieben: Konflikte werden mit Patches zur manuellen Anwendung aufgelistet (oder übergeben Sie `--overwrite-files`). Lehnt einen unsauberen Git-Tree ab, sofern nicht `--force` übergeben wird. Optionen: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: Vergleicht deklarierte Abhängigkeitsbereiche mit dem aktuellen Kit (`package | project | kit | source | status`, oder `--json`), ohne Dateien zu ändern.
- **`zealakit doctor`**: Prüft Node-/Go-/Python-(`uv`)-Toolchains; innerhalb eines generierten Projekts werden Konformitäts-`diagnostics[]`, `.env` vs. `.env.example`, `.cursor -> .agents` und installierte Abhängigkeiten angehängt. Fehler beenden mit `3`.
- **`zealakit info --json`**: Gibt Templates, Recipes, Ökosysteme, Kategorien und Kompatibilitätsregeln aus (`schemaVersion: 5`). Filter (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) werden mit AND-Semantik kombiniert.
- **`zealakit mcp --root <dir>`**: Startet den auf `--root` beschränkten stdio-MCP-Server (`--read-only`, `--allow-network`, `--allow-destructive`) — siehe [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md).

---

## Configuration (`zealakit.json` & Defaults)

Jedes generierte Projekt speichert `kitVersion`, `template`, `recipes`, `requestedRecipes` und `createdAt` in `zealakit.json`. `$schema` verweist auf `./node_modules/zealakit/schema/zealakit.schema.json`, sofern lokal vorhanden, oder fällt auf die an `kitVersion` gebundene Schema-URL zurück. Deaktivierbar mit `--no-manifest`.

Standardwerte werden aus `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` und `--config <file>` geladen:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Code | Bedeutung                                                                        |
| ---- | -------------------------------------------------------------------------------- |
| `0`  | Erfolg, oder der Benutzer hat eine interaktive Eingabeaufforderung abgebrochen   |
| `1`  | Unerwarteter interner Fehler                                                     |
| `2`  | Ungültige Verwendung (unbekanntes Flag, falscher Wert, widersprüchliche Recipes) |
| `3`  | Validierungs-, Kompatibilitäts- oder Projektprüfungsfehler                       |

Exit-Codes sind Teil des Stabilitätsvertrags — siehe [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md).
