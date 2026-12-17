# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` startet einen [Model Context Protocol](https://modelcontextprotocol.io)-Server über stdio, sodass Coding-Agents Projekte mit strukturierten, validierten Aufrufen planen, erstellen, aktualisieren und prüfen können, anstatt CLI-Flags zu erraten.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Registrieren Sie ihn beispielsweise in Claude Code (`.mcp.json`) oder Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | nein | Metadaten mit denselben Filtern wie `zealakit info` |
| `plan` | nein | Dateien, Pakete, Prüfungen und Blocker für ein neues Projekt |
| `create` | ja | Erfordert `confirm: true` und ein `planToken` von `plan`; lehnt ein nicht-leeres Ziel ab |
| `plan_stack` | nein | Probelauf für Multi-App `monorepo` (Node-Workspace) oder `polyrepo` (ökosystemübergreifende Geschwister-Repos) |
| `create_stack` | ja | Erfordert `confirm: true` und ein `planToken` von `plan_stack`; erstellt `monorepo`-Workspace oder `polyrepo`-Geschwister-Repos innerhalb von `--root` |
| `add` | nur mit `dryRun: false` | Fügt einem Projekt Recipes hinzu (`dryRun: false` erfordert `planToken`); Konflikte werden gemeldet, niemals stillschweigend überschrieben |
| `check` | nur mit `fix: true` | Struktur-/Manifest-/Skill-Konformitätsprüfung (`schema/check.schema.json`) |
| `doctor` | nein | Projekt-Gesundheitsprüfung (`zealakit.project.check()`); CLI `zealakit doctor` ergänzt Toolchain-Prüfungen |
| `outdated` | nein | Vergleicht Projektabhängigkeitsbereiche mit dem aktuellen Kit |
| `list_tools`, `tool_guide` | nein | Optionale, schreibgeschützte Lighthouse-Tools und Guides (proaktive Abfragen überspringen, wenn ein vergleichbares Plugin/Skill/CLI aktiv ist; `tool_guide` akzeptiert `localDir?`, führt ein Offline-Pre-Install-Sicherheitsgate mit Untrusted-Data-Kennzeichnung aus und installiert niemals automatisch) |
| `upgrade_tools` | nein | Prüft Upstream-Releases mittels TTL-Cache (`3`/`7`/`30` Tage); in MCP standardmäßig offline, sofern `--allow-network` nicht gesetzt ist |
| `list_skills` | nein | Listet progressive Skills (`design-patterns`, `system-design`) und Installationsstatus auf |
| `add_skill`, `upgrade_skills` | nur mit `dryRun: false` | Vorschau oder Installation/Aktualisierung von Zealakit-verwalteten progressiven Skills (`dryRun: false` erfordert `planToken`) ohne fremde Skills anzutasten |
| `audit_skills` | nein | Statisches Offline-Sicherheitsaudit für lokale Workspace-Skills/Agent-Docs oder ein einzelnes Skill-Verzeichnis innerhalb von `--root` |

Regeln: Jeder Pfad ist relativ zu `--root` und wird unter Verfolgung von Symlinks aufgelöst — alles, was ausbricht, wird abgelehnt. Schreib-Tools (`create`, `create_stack`, `add`, `add_skill`, `upgrade_skills`) verlangen ein `planToken` aus einem vorherigen Dry-Run, und Workspace- sowie externe Ausgaben tragen eine Warnung für nicht vertrauenswürdige Daten. `--read-only` deaktiviert alle Schreib-Tools, `--allow-network` erlaubt ausgehende Anfragen in `upgrade_tools` und `--allow-destructive` aktiviert `overwriteFiles`/`force`. stdout überträgt ausschließlich Protokollnachrichten. Der Server ist direkt auf JSON-RPC/stdio (ohne SDK-Abhängigkeit) auf Basis von `zealakit/api` implementiert.
