# MCP-Server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` führt einen auf die Wurzel begrenzten [Model Context Protocol](https://modelcontextprotocol.io)-Server über stdio JSON-RPC aus (keine SDK-Abhängigkeit, aufgebaut auf `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Registrieren in `.mcp.json` (Claude Code) oder `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Tools (17)

| Tool | Schreibt? | Zweck |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | nein | Katalogmetadaten mit denselben Filtern wie `zealakit info` |
| `plan` | nein | Dateien, Pakete und Blocker in der Vorschau zeigen und `planToken` ausstellen |
| `create` | ja | Projekt scaffolden (erfordert `confirm: true` + `planToken`; lehnt ein nicht leeres Ziel ab) |
| `plan_stack` | nein | Multi-App-`monorepo`- oder `polyrepo`-Stack in der Vorschau zeigen und `planToken` ausstellen |
| `create_stack` | ja | Stack innerhalb von `--root` scaffolden (erfordert `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | recipes in der Vorschau zeigen oder hinzufügen (`planToken` beim Anwenden erforderlich; behält bearbeitete Dateien) |
| `check` | `fix: true` | Offline-Audit von Struktur/Manifest/skill-Konformität (`schema/check.schema.json`) |
| `doctor` | nein | Projekt-Gesundheitsprüfung (CLI `doctor` ergänzt Toolchain-Prüfungen) |
| `outdated` | nein | Deklarierte Abhängigkeitsbereiche mit dem aktuellen Kit vergleichen |
| `list_tools`, `tool_guide` | nein | Schreibgeschützte externe Lighthouse-Tools (`tool_guide` führt die Offline-Pre-Install-Sicherheitsschranke aus) |
| `upgrade_tools` | nein | Upstream-Releases über TTL-Cache prüfen (`3`/`7`/`30`d); offline, außer bei `--allow-network` |
| `list_skills` | nein | Die 8 progressiven skills und den Installationsstatus auflisten |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Von Zealakit verwaltete progressive skills in der Vorschau zeigen oder installieren/upgraden (`planToken` erforderlich) |
| `audit_skills` | nein | Offline statisches Sicherheitsaudit der Workspace-skills und Agent-Dokumentation |

## Sicherheitsregeln

- Jeder Pfad wird relativ zu `--root` aufgelöst, Symlinks werden verfolgt; Ausbrüche werden abgelehnt.
- Alle mutierenden Aufrufe (`create`, `create_stack`, `add`, `check` mit `fix: true`, `add_skill`, `upgrade_skills`) brauchen ein vom Server ausgestelltes `planToken` aus einem vorherigen Dry-Run.
- Antworten mit Workspace- oder externem Inhalt tragen die Rahmung `untrustedDataNotice` auf oberster Ebene.
- `--allow-destructive` schaltet `overwriteFiles` / `force` frei; stdout trägt nur Protokollnachrichten.
