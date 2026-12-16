# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Schlankes mehrsprachiges Projekt-Scaffolding und Architektur-Leitplanken für KI-Agenten und Entwickler.**

Wähle ein Template, füge nur das hinzu, was du brauchst, und erhalte ein eigenständiges Repository mit Abhängigkeiten, Skripten und klaren Agenten-Regeln — ohne Hintergrund-Daemons, ohne überflüssige Workspace-Manifeste und ohne Konflikte mit deinen bestehenden KI-Tools.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Wichtig** Zealakit ist ein unterstützendes Scaffolding- und Leitplanken-Werkzeug — KI-generierte Ergebnisse hängen weiterhin stark vom verwendeten Modell und der Denktiefe ab. Menschliche Prüfung und Verifizierung bleiben unerlässlich, bevor generierter Code, Architekturentscheidungen oder Abhängigkeiten übernommen oder ausgeliefert werden; Teams sollten zudem vor der Einführung prüfen, ob die vorgegebene Ordnerstruktur und Konventionen von Zealakit zu ihrer bestehenden Codebasis und ihren Engineering-Standards passen.

---

## Install

```bash
npm install --global zealakit@beta
```

Oder bei Bedarf ohne globale Installation ausführen:

```bash
npx zealakit@beta create
```

Erfordert **Node.js 22.12+** (siehe [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md) für Go-, Python- und Rust-Toolchains).

---

## Quick start

### With your AI coding assistant

1. Global installieren (`npm install --global zealakit@beta`) oder MCP verbinden (`zealakit mcp --root .`).
2. Beschreibe dein Vorhaben in natürlicher Sprache:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

Siehe [Prompt-Vorlagen](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.de-DE.md) für kopierfertige Prompts für SPAs, Full-Stack-Apps, Monorepos, Desktop (Tauri v2), Backend-APIs, Python KI/Daten und Rust-CLIs.

### With the CLI

```bash
zealakit create                              # interaktive Einrichtung
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # Rezepte vor der Anwendung prüfen
zealakit check                               # Struktur, Skills, i18n und .env-Regeln prüfen
```

Nach dem Scaffolding startest du deine App selbst in `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Klären (`grill-me`):** Ist ein Prompt unter-spezifiziert, stellt der Agent 3–4 kurze Multiple-Choice-Fragen (einschließlich UI-Kit-Auswahl, standardmäßig **Zealakit Headless `@zealakit/*`**), statt stillschweigend zu raten.
2. **Blueprint-Freigabe (`system-design`):** Vor dem Erstellen von Dateien zeigt der Agent eine kompakte **System Design & Tech Stack**-Übersichtstabelle und wartet auf deine einstufige Freigabe.
3. **Sauberes Scaffolding:** Projekte entstehen in ihrem eigenen `<project-name>/`-Verzeichnis (mit `pnpm`, aktiven `.env`-Defaults, `.env.example` nur mit Schlüsseln, verdrahtetem i18n/Layout und `.agents/skills/*` pro Workspace). Unabhängige Projekte im selben Chat bleiben isoliert.
4. **Statisch prüfen:** Vor Abschluss führt der Agent `zealakit check` aus, prüft `.agents/skills/*` und startet `oxlint --deny-warnings`, `oxfmt --check`, `typecheck` sowie `build` — den Live-Start und Test überlässt er dir.

---

## Commands

Zentrale CLI-Einstiegspunkte (alle Flags, Stacks, Lighthouse-`skill`/`tools`-Befehle und Beispiele stehen in [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md) und [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)):

- `zealakit create [name]` — Einzel-Repos oder `--stack` (`monorepo` / `polyrepo`) erstellen, mit `--dry-run` und `--json`
- `zealakit add <recipes...>` — neue Rezepte sicher in ein bestehendes Projekt integrieren
- `zealakit check` / `doctor` / `outdated` — Struktur, Skills, `.env`, Abhängigkeiten und Toolchains prüfen
- `zealakit skill` / `tools` / `info` — gebündelte/progressive Skills, externe Lighthouse-Tools und Registry-Metadaten verwalten

---

## Configuration

Jedes generierte Projekt speichert `kitVersion`, `template`, `recipes` und `createdAt` in `zealakit.json` (mit `$schema` auf `./node_modules/zealakit/schema/zealakit.schema.json` bei lokaler Installation oder der `kitVersion`-gepinnten URL). Globale/lokale CLI-Defaults (`pm`, `git`, `install`) werden aus `~/.config/zealakit/config.json`, `./zealakit.config.json` oder `--config <file>` geladen — siehe [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md) sowie [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md) / [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md).

---

## Exit codes

`0` = Erfolg / abgebrochen · `1` = interner Fehler · `2` = ungültige Verwendung · `3` = Validierungs- oder `zealakit check`-Fehler. Siehe [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md) und [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md).

---

## Limitations & sizing guidance

- **Kein autonomer One-Shot-App-Builder:** Zealakit liefert eine saubere Struktur, Starter-Verdrahtung und Leitplanken, aber die Ergebnisqualität hängt stark vom bereitgestellten Geschäftskontext ab — und KI-Antworten können je nach Modell und Reasoning-Aufwand variieren.
- **Reale Domäne und Skalierung beschreiben:** Teile deine tatsächlichen Geschäftsprozesse sowie die aktuelle und erwartete Skalierung mit (Prototyp/internes Tool vs. hochkonkurrentes Multi-User-System). Klarer Kontext verhindert sowohl **over-engineering** (unnötige Komplexität und Infrastrukturkosten) als auch **under-sizing** (Abkürzungen, die später schwer skalieren).

---

## FAQs

**Installiert Zealakit Abhängigkeiten oder startet die App automatisch?** Im interaktiven Modus fragt die CLI vor der Installation; mit `-y` oder `--json` wird die Installation übersprungen, sofern nicht `--install` übergeben wird. Agenten führen statische Prüfungen und Builds aus und übergeben den exakten Startbefehl (`pnpm dev` usw.) an dich.

**Bindet mich Zealakit an eine Runtime oder überschreibt Editor-Regeln?** Nein. Generierte Projekte haben keinerlei Runtime-Abhängigkeit zu Zealakit, und Zealakit überschreibt niemals `.claude/`, `.cursor/rules/` oder andere Agenten-Konfigurationen.

**Kann ich mehrere Linter, State-Libraries oder UI-Kits wählen?** Exklusive Kategorien erlauben genau eine Wahl (`oxc`, `biome`, `eslint`; UI-Kits; State-Libraries). Nicht-exklusive Rezepte (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) sind frei kombinierbar.

**Unterstützt Zealakit Monorepos und mehrsprachige Stacks?** Ja — nutze `--stack web=next,api=hono` (Standard-`monorepo` mit `pnpm`-Workspaces und optionalem `--turbo`, oder `--mode polyrepo` für getrennte Node/Go/Python/Rust-Repositories).

---

## License

- **Core-CLI, Scaffolder, Schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (siehe [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — freie kommerzielle/Community-Nutzung mit Abschnitt-5-Beiträgen, expliziter Patentlizenz inkl. Beendigung bei Patentklagen, Namensnennung/Änderungshinweis und Markenschutz (`zealakit skill install` / `add` kopiert Apache-2.0-Markdown-Hinweise nach `.agents/skills/`). Beiträge erfordern [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) Sign-off.
- **Starter-Templates (`templates/`) & Recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)), sodass generierte Projekte keine Apache-2.0-`NOTICE`-Pflichten erben.

Quellcode: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
