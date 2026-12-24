# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` runs a [Model Context Protocol](https://modelcontextprotocol.io) server on stdio so coding agents can plan, create, update, and verify projects with structured, validated calls instead of guessing CLI flags.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Register it, for example in Claude Code (`.mcp.json`) or Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | no | Metadata with the same filters as `zealakit info` |
| `plan` | no | Files, packages, checks, blockers for a new project |
| `create` | yes | Needs `confirm: true` and `planToken` from `plan`; refuses a non-empty target |
| `plan_stack` | no | Dry-run multi-app `monorepo` (Node workspace) or `polyrepo` (cross-ecosystem sibling repos) |
| `create_stack` | yes | Needs `confirm: true` and `planToken` from `plan_stack`; creates `monorepo` workspace or `polyrepo` sibling repos inside `--root` |
| `add` | only with `dryRun: false` | Adds recipes to a project (`dryRun: false` requires `planToken`); conflicts are reported, never overwritten silently |
| `check` | only with `fix: true` | Structural/manifest/skill compliance check (`schema/check.schema.json`) |
| `doctor` | no | Project health check (`zealakit.project.check()`); CLI `zealakit doctor` adds toolchain checks |
| `outdated` | no | Compare project dependency ranges against the current kit |
| `list_tools`, `tool_guide` | no | Opt-in, read-only Lighthouse external tools and setup guides (skip proactive calls when a comparable plugin/skill/CLI is active; `tool_guide` accepts `localDir?` and runs an offline pre-install security gate with untrusted-data framing, never auto-installing) |
| `upgrade_tools` | no | Check upstream releases using TTL cache (`3`/`7`/`30`d); offline by default in MCP unless `--allow-network` is set |
| `list_skills` | no | List progressive skills (`grill-me`, `design-patterns`, `system-design`, `analyze`, `plan`, `review`, `workflow`, `terse-chat`) and install status |
| `add_skill`, `upgrade_skills` | only with `dryRun: false` | Preview or install/upgrade Zealakit-managed progressive skills (`dryRun: false` requires `planToken`) without touching foreign skills |
| `audit_skills` | no | Offline static security audit for workspace-local skills/agent docs or a standalone skill directory inside `--root` |

Rules: every path is relative to `--root` and resolved with symlinks followed — anything that escapes is refused. Write tools (`create`, `create_stack`, `add`, `check` on `fix: true`, `add_skill`, `upgrade_skills`) require a server-issued `planToken` from a prior dry run/plan, and workspace/external outputs carry untrusted-data framing. Pass `--read-only` to disable all write tools, `--allow-network` to allow outbound release checks in `upgrade_tools`, and `--allow-destructive` to enable `overwriteFiles`/`force`. stdout carries only protocol messages. The server is implemented directly on JSON-RPC/stdio (no SDK dependency) on top of `zealakit/api`.
