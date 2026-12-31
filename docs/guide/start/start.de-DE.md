# Mit Zealakit beginnen

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [Benutzerhandbücher](../README.md)

Zealakit erstellt ein Projekt aus einem template und einer Menge von recipes. Installieren Sie es zuerst. Nutzen Sie es dann mit einem AI-Coding-Agenten, oder führen Sie dieselben Befehle selbst aus.

Dieser Checkout dokumentiert `1.0.0-beta.13`. Das öffentliche npm-Paket `zealakit` ist weiterhin `1.0.0-beta.12`. Nach der Installation zeigt `zealakit --version`, welche Release Sie haben. Die Befehle auf dieser Seite brauchen `1.0.0-beta.13`.

## Entscheiden, ob Sie es nutzen

Nutzen Sie Zealakit, wenn Sie über wiederholte Agent-Läufe dasselbe Scaffold, dieselbe recipe-Menge und dieselben Offline-Prüfungen wollen. Eine einmalige Änderung in einem bestehenden Repository kann außerhalb von Zealakit bleiben, wenn dieses Repository vom Kit unbeschrieben bleiben soll.

| Bestandteil | Was er tut | Wie Sie ihn erhalten |
| --- | --- | --- |
| CLI `zealakit` | Projekte in der Vorschau zeigen und erstellen, recipes hinzufügen, Struktur prüfen, Artefakte reviewen | `npm install --global zealakit` |
| MCP | Lässt einen Editor dieselben Planungs- und Prüf-Tools über stdio aufrufen | `zealakit mcp --root .` nachdem die CLI verfügbar ist |
| Skills | Kurze Anweisungen, die ein Agent für Scaffolding und Review laden kann | Gebündelt unter `skills/`; Installation mit `zealakit skill install` |
| Host-plugin | Lässt Claude, Codex, DSH, Antigravity oder Grok die Zealakit-Befehle und den MCP-Server laden | `zealakit plugin install` oder `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Gemeinsame Verträge für Pfade, Artefakte und Satelliten | Workspace-Paket in diesem Checkout; auf npm unveröffentlicht |
| Coding pack | Templates und recipes | `@zealakit/zlk-pack-coding`, installiert durch `zealakit setup`, unveröffentlicht |
| UX/UI pack | Reine Text-Spezifikationen und Audits | `@zealakit/zlk-pack-uxui`, installiert durch `zealakit setup`, unveröffentlicht |
| Multimedia pack | Bild-, Video- und Audio-Spezifikationen | `@zealakit/zlk-pack-multimedia`, installiert durch `zealakit setup`, unveröffentlicht |
| 3D pack | Scene-Spezifikationen, Modell-Build-Dateien und Budget-Audits | `@zealakit/zlk-pack-3d`, installiert durch `zealakit setup`, unveröffentlicht |

`npm install --global zealakit` installiert die CLI. Führen Sie `zealakit setup` aus, um eine Sprache zu wählen, die bereits installierten packs zu prüfen und packs zu behalten, hinzuzufügen oder zu entfernen. Die CLI kann eine Vorschau zeigen und ein Scaffold anlegen, wenn ein pack fehlt. Ein pack-Befehl hält an, wenn dieses pack fehlt. Node.js, pnpm und jede Ökosystem-Toolchain bleiben extern.

Ein Mensch entscheidet weiterhin über das Produktversprechen, gibt einen Screenshot oder ein Video frei und autorisiert die Veröffentlichung.

## Installieren

Sie brauchen Node.js 22.12 oder neuer. Prüfen Sie Node.js mit `node --version`.

```bash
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

## Das erste nützliche Ergebnis erhalten

### Mit einem AI-Agenten

Öffnen Sie den Ordner für das neue Projekt in Ihrem AI-Coding-Agenten.

Fügen Sie diesen Prompt ein:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Wenn der Agent den Plan zeigt, geben Sie ihn frei oder bitten Sie um eine Änderung. Wenn der Agent Ihnen den Startbefehl gibt, führen Sie ihn aus. Für dieses Beispiel:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` gibt eine lokale URL aus. Öffnen Sie diese URL in einem Browser.

Nach `zealakit plugin install` kann der Host einen Stage-Befehl ausführen. Fügen Sie die Anfrage auf derselben Zeile hinzu:

```text
/zlk-analyze Write the product facts for a todo app
```

Die Befehlsliste und die Namen für Claude und Codex stehen unter [Mit einem AI-Agenten arbeiten](../agents/agents.de-DE.md).

### Mit der CLI

Beginnen Sie in einem leeren Arbeitsverzeichnis.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Geprüftes Ergebnis: Exit `0`, eine Vorschau mit dem Titel `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` als auto markiert und die Zeile `No files were written.` Das Vorschauverzeichnis bleibt leer.

`create` hat keine Option `--cwd`. Führen Sie den Befehl aus dem Arbeitsverzeichnis aus, das das Projekt erhalten soll.

Wenden Sie denselben Plan nur an, wenn Sie Dateien auf der Festplatte wollen:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

Das schreibt `~/zealakit-preview/contact-preview/`, einschließlich `zealakit.json`, Quelldateien und Agent-skill-Dateien. Es überspringt die Paketinstallation und den ersten Git-Commit, wenn Sie `--no-install` und `--no-git` übergeben. Prüfen Sie den Erfolg mit:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Wiederherstellung:

| Was Sie sehen | Was zu tun ist |
| --- | --- |
| `unknown option '--cwd'` bei `create` | `cd` in das Arbeitsverzeichnis und `create` erneut ausführen |
| Die Vorschau sagt, das Ziel ist nicht leer | Einen neuen Projektnamen wählen oder `--force` erst übergeben, nachdem Sie das Verzeichnis geprüft haben |
| `zealakit` wird nicht gefunden | `npm install --global zealakit` ausführen, dann ein neues Terminal öffnen |
| `zealakit --version` gibt `1.0.0-beta.12` aus | Das öffentliche npm installiert weiterhin diese Release. Die pack-Auswahl von `setup`, `plugin install` und `recipe resolve` brauchen `1.0.0-beta.13` |

Weiter: [einer Funktion folgen](../feature/feature.de-DE.md).
