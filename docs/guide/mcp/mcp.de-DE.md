# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` startet einen [Model Context Protocol](https://modelcontextprotocol.io)-Server über stdio, sodass Coding-Agents Projekte mit strukturierten, validierten Aufrufen planen, erstellen, aktualisieren und prüfen können, anstatt CLI-Flags zu erraten.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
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
| `create` | ja | Erfordert `confirm: true`; lehnt ein nicht-leeres Ziel ab |
| `plan_stack` | nein | Probelauf für Multi-App `monorepo` (Node-Workspace) oder `polyrepo` (ökosystemübergreifende Geschwister-Repos) |
| `create_stack` | ja | Erfordert `confirm: true`; erstellt `monorepo`-Workspace oder `polyrepo`-Geschwister-Repos innerhalb von `--root` |
| `add` | nur mit `dryRun: false` | Fügt einem Projekt Recipes hinzu; Konflikte werden gemeldet, niemals stillschweigend überschrieben |
| `check` | nur mit `fix: true` | Struktur-/Manifest-/Skill-Konformitätsprüfung (`schema/check.schema.json`) |
| `doctor` | nein | Projekt-Gesundheitsprüfung (`zealakit.project.check()`); CLI `zealakit doctor` ergänzt Toolchain-Prüfungen |
| `outdated` | nein | Vergleicht Projektabhängigkeitsbereiche mit dem aktuellen Kit |
| `list_tools`, `tool_guide` | nein | Durchsucht kuratierte externe Lighthouse-Tools und Einrichtungs-/Workflow-Guides |
| `upgrade_tools` | nein | Prüft Upstream-Releases mittels TTL-Cache (`3`/`7`/`30` Tage) mit Offline-Fallback |
| `list_skills` | nein | Listet progressive Skills (`design-patterns`, `system-design`) und Installationsstatus auf |
| `add_skill`, `upgrade_skills` | nur mit `dryRun: false` | Vorschau oder Installation/Aktualisierung von Zealakit-verwalteten progressiven Skills ohne fremde Skills anzutasten |

Regeln: Jeder Pfad ist relativ zu `--root` und wird unter Verfolgung von Symlinks aufgelöst — alles, was ausbricht, wird abgelehnt. stdout überträgt ausschließlich Protokollnachrichten. Der Server ist direkt auf JSON-RPC/stdio (ohne SDK-Abhängigkeit) auf Basis von `zealakit/api` implementiert.
