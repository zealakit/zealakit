# MCP Server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` runs a root-confined [Model Context Protocol](https://modelcontextprotocol.io) server over stdio JSON-RPC (no SDK dependency, built on `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Register in `.mcp.json` (Claude Code) or `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Tools (17)

| Tool | Writes? | Purpose |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | no | Catalog metadata with the same filters as `zealakit info` |
| `plan` | no | Preview files, packages, blockers, and issue `planToken` |
| `create` | yes | Scaffold project (requires `confirm: true` + `planToken`; rejects non-empty target) |
| `plan_stack` | no | Preview multi-app `monorepo` or `polyrepo` stack and issue `planToken` |
| `create_stack` | yes | Scaffold stack inside `--root` (requires `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | Preview or add recipes (`planToken` required on apply; keeps edited files) |
| `check` | `fix: true` | Offline structural/manifest/skill compliance audit (`schema/check.schema.json`) |
| `doctor` | no | Project health check (CLI `doctor` adds toolchain probes) |
| `outdated` | no | Compare declared dependency ranges with current kit |
| `list_tools`, `tool_guide` | no | Read-only Lighthouse external tools (`tool_guide` runs offline pre-install security gate) |
| `upgrade_tools` | no | Check upstream releases via TTL cache (`3`/`7`/`30`d); offline unless `--allow-network` |
| `list_skills` | no | List the 8 progressive skills and install status |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Preview or install/upgrade Zealakit-managed progressive skills (`planToken` required) |
| `audit_skills` | no | Offline static security audit of workspace skills and agent docs |

## Security Rules

- Every path is resolved relative to `--root` with symlinks followed; escapes are refused.
- All mutating calls (`create`, `create_stack`, `add`, `check` with `fix: true`, `add_skill`, `upgrade_skills`) require a server-issued `planToken` from a prior dry run.
- Responses containing workspace or external content carry top-level `untrustedDataNotice` framing.
- `--allow-destructive` unlocks `overwriteFiles` / `force`; stdout carries protocol messages only.
