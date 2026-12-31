# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Projektgerüst und Prüfungen für einen AI-Coding-Agenten.**

Zealakit gibt dem Agenten ein template, ausgewählte recipes und einen kurzen nächsten Schritt. Der Agent zeigt eine Änderung in der Vorschau, wartet auf Ihre Freigabe, schreibt die Dateien und prüft das Ergebnis. Dieselben Befehle können Sie selbst ausführen.

Nutzen Sie Zealakit, wenn Sie über wiederholte Agent-Läufe dasselbe Scaffold, dieselbe recipe-Menge und dieselben Offline-Prüfungen wollen. Eine einmalige Änderung in einem bestehenden Repository kann außerhalb von Zealakit bleiben, wenn dieses Repository vom Kit unbeschrieben bleiben soll.

Der Katalog hat 31 templates und 96 recipes für `node`, `go`, `python`, `rust` und `godot`.

`zealakit --version` → `1.0.0-beta.13`

[Alle Anleitungen](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [Mit einem AI-Agenten arbeiten](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.de-DE.md) · [technischen Spezifikation](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

## Install

Sie brauchen Node.js 22.12 oder neuer. Prüfen Sie Node.js mit `node --version`. Für die Beispiele brauchen Sie [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` fragt nach einer Sprache und zeigt die bereits installierten packs. Wählen Sie die packs, die Sie behalten. Setup installiert jedes pack, das Sie hinzufügen, und entfernt jedes pack, das Sie abwählen. Sie können mehr als ein pack auswählen. Führen Sie `zealakit setup` erneut aus, um die installierten packs zu ändern.

Claude, Codex, DSH, Antigravity und Grok nutzen ein plugin. Installieren Sie es für einen Host oder installieren Sie jeden erkannten Host:

```bash
zealakit plugin install claude
zealakit plugin install
```

Installieren Sie für einen Agenten, der nicht auf dieser Liste steht, den skill im Projektordner:

```bash
zealakit skill install
```

## Quick start

Öffnen Sie den Projektordner im Agenten.

Fügen Sie diesen Prompt ein:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Weitere Prompts stehen unter [Prompt-Vorlagen](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.de-DE.md).

Wenn der Agent den Plan zeigt, geben Sie ihn frei oder bitten Sie um eine Änderung. Wenn der Agent Ihnen den Startbefehl gibt, führen Sie ihn aus. Für dieses Beispiel:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` gibt eine lokale URL aus. Öffnen Sie diese URL in einem Browser.

## Use as AI plugin

Nach `zealakit plugin install` können Claude, Codex, DSH, Antigravity und Grok die Stage-Befehle `/zlk-*` ausführen. Fügen Sie die Anfrage auf derselben Zeile hinzu. Sie können so beginnen:

```text
/zlk-analyze Write the product facts for a todo app
```

| Befehl | Was der Agent tut |
| --- | --- |
| `/zlk-analyze` | Schreibt Discovery und Geschäftsanalyse unter `docs/product/` |
| `/zlk-plan` | Schreibt den Phasenplan und hält für Ihre Freigabe an |
| `/zlk-uxui` | Schreibt eine textuelle UX/UI-Spezifikation. Braucht `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Zeigt die Codeänderung in der Vorschau, wartet auf Freigabe, schreibt und prüft dann. Der Agent fragt, bevor er `@zealakit/zlk-pack-coding` nutzt |
| `/zlk-create-image` | Bereitet die Bildspezifikation und den Asset-Plan vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Bereitet das Video-Storyboard vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Bereitet das Audio-Cue-Sheet vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Erstellt das 3D-Modell aus der freigegebenen Analyse und dem Plan. Nutzt ein vorhandenes 3D-plugin, einen vorhandenen 3D-skill oder ein vorhandenes 3D-Werkzeug, wenn eines da ist. Schlägt Sculta nur vor, wenn keines vorhanden ist |
| `/zlk-review` | Schreibt den Review-Bericht |
| `/zlk-workflow` | Führt die ausgewählten Stages aus einer gemeinsamen Analyse aus |

> Hinweis für Claude und Codex: Claude nutzt `/zealakit:analyze` und behält weiterhin den älteren Namen `/zealakit:zlk-analyze`. Codex nutzt `$zlk-analyze` und `$analyze`. Wenn Codex den plugin-Namen nutzt, tippen Sie `$zealakit:zlk-analyze` oder `$zealakit:analyze`. Wenn ein Befehl fehlt, starten Sie eine neue Agent-Sitzung.

## With the CLI

Beginnen Sie in einem leeren Arbeitsverzeichnis.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

Geprüftes Ergebnis: Exit `0`, eine Vorschau mit dem Titel `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` als auto markiert und die Zeile `No files were written.` Das Vorschauverzeichnis bleibt leer.

`create` hat keine Option `--cwd`. Führen Sie den Befehl aus dem Arbeitsverzeichnis aus, das das Projekt erhalten soll.

Wenden Sie denselben Plan nur an, wenn Sie Dateien auf der Festplatte wollen:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

Das schreibt `~/zealakit-preview/my-app/`, einschließlich `zealakit.json`, Quelldateien und Agent-skill-Dateien. Es überspringt die Paketinstallation und den ersten Git-Commit, wenn Sie `--no-install` und `--no-git` übergeben. Prüfen Sie den Erfolg mit:

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

Wiederherstellung:

| Was Sie sehen | Was zu tun ist |
| --- | --- |
| `unknown option '--cwd'` bei `create` | `cd` in das Arbeitsverzeichnis und `create` erneut ausführen |
| Die Vorschau sagt, das Ziel ist nicht leer | Einen neuen Projektnamen wählen oder `--force` erst übergeben, nachdem Sie das Verzeichnis geprüft haben |
| `zealakit` wird nicht gefunden | `npm install --global zealakit` ausführen, dann ein neues Terminal öffnen |

Weiter: [einer Funktion folgen](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.de-DE.md).

## Agent support

| Oberfläche | Was der Agent erhält |
| --- | --- |
| Host-plugin | Claude, DSH, Antigravity und Grok laden die Befehle `/zlk-*`. Codex lädt dieselben Stages als skills. DSH lädt zusätzlich den MCP-Client. |
| Skill | `.agents/skills/zealakit/` weist den Agenten an, eine Vorschau zu zeigen, auf die Freigabe zu warten und zu prüfen. |
| MCP | `mcp --root .` stellt 17 Tools in diesem Ordner bereit. |
| CLI | Dieselben Befehle, mit JSON-Ausgabe für den nächsten Schritt. |

Das plugin ruft das lokale CLI auf. Es bündelt weder templates noch recipes noch die Zealakit-Binärdatei. Sie geben weiterhin den Plan, den Screenshot und das Video frei.

### SDK & Packs

| Bestandteil | Was er tut | Wie Sie ihn erhalten |
| --- | --- | --- |
| SDK `@zealakit/zlk-sdk` | Gemeinsame Verträge für Pfade, Artefakte und Satelliten | `pnpm add @zealakit/zlk-sdk` |
| Coding pack | Templates und recipes | `zealakit setup` → `coding` |
| UX/UI pack | Reine Text-Spezifikationen und Audits | `zealakit setup` → `uxui` |
| Multimedia pack | Bild-, Video- und Audio-Spezifikationen | `zealakit setup` → `multimedia` |
| 3D pack | Scene-Spezifikationen, Modell-Build-Dateien und Budget-Audits | `zealakit setup` → `3d` |

Die CLI kann eine Vorschau zeigen und ein Scaffold anlegen, wenn ein pack fehlt. Ein pack-Befehl hält an, wenn dieses pack fehlt. Node.js, pnpm und jede Ökosystem-Toolchain bleiben extern.

### MCP

```json
{
  "mcpServers": {
    "zealakit": {
      "command": "zealakit",
      "args": ["mcp", "--root", "."]
    }
  }
}
```

## Commands

| Befehl               | Was er tut                                                            |
| -------------------- | --------------------------------------------------------------------- |
| `create`             | Zeigt ein Projekt aus einem template in der Vorschau oder schreibt es |
| `add`                | Zeigt recipes in der Vorschau oder wendet sie an                      |
| `recipe resolve`     | Findet ein kompatibles recipe für einen intent                        |
| `check`              | Prüft Projektstruktur, skills und env-Regeln                          |
| `setup`              | Zeigt installierte packs und fügt packs hinzu oder entfernt sie       |
| `plugin install`     | Installiert ein Host-plugin                                           |
| `skill install`      | Schreibt den router skill in das Projekt                              |
| `mcp`                | Startet den auf root begrenzten MCP-Server                            |
| `review`             | Prüft und erfasst die Liefergegenstände eines features                |
| `workflow --summary` | Gibt den feature-Status und die nächste Aktion aus                    |

Die vollständigen Flags stehen in der [CLI-Referenz](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md). Templates und recipes stehen unter [templates & recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md).

## Configuration

Ein erzeugtes Projekt speichert `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` und `createdAt` in `zealakit.json`. `--no-manifest` lässt diese Datei weg. CLI-Standardwerte werden aus der Benutzerdatei `config.json`, aus `./zealakit.config.json` oder aus `--config <file>` geladen. Die Benutzerdatei liegt in `$ZEALAKIT_CONFIG_DIR`, sonst in `$XDG_CONFIG_HOME/zealakit`, sonst in `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Code | Bedeutung                                                         |
| ---- | ----------------------------------------------------------------- |
| `0`  | Erfolg, oder die interaktive Aufforderung wurde abgebrochen       |
| `1`  | Unerwarteter interner Fehler                                      |
| `2`  | Ungültige Nutzung                                                 |
| `3`  | Validierung, Kompatibilität, Sicherheit oder check fehlgeschlagen |

## License

CLI, Schemas und mitgelieferte skills stehen unter [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Templates und recipes stehen unter [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). Siehe [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
