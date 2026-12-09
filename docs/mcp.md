# MCP server

`zealakit mcp` runs a [Model Context Protocol](https://modelcontextprotocol.io) server on stdio so coding agents can plan, create, update, and verify projects with structured, validated calls instead of guessing CLI flags.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
```

Register it, for example in Claude Code (`.mcp.json`) or Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool                             | Writes?                   | What it does                                                                                    |
| -------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------- |
| `list_templates`, `list_recipes` | no                        | Metadata with the same filters as `zealakit info`                                               |
| `plan`                           | no                        | Files, packages, checks, blockers for a new project                                             |
| `create`                         | yes                       | Needs `confirm: true`; refuses a non-empty target                                               |
| `plan_stack`                     | no                        | Dry-run multi-app `monorepo` (Node workspace) or `polyrepo` (cross-ecosystem sibling repos)     |
| `create_stack`                   | yes                       | Needs `confirm: true`; creates `monorepo` workspace or `polyrepo` sibling repos inside `--root` |
| `add`                            | only with `dryRun: false` | Adds recipes to a project; conflicts are reported, never overwritten silently                   |
| `check`                          | only with `fix: true`     | Structural/manifest/skill compliance check (`schema/check.schema.json`)                         |
| `doctor`                         | no                        | Project health check (`zealakit.project.check()`); CLI `zealakit doctor` adds toolchain checks  |
| `outdated`                       | no                        | Compare project dependency ranges against the current kit                                       |
| `list_tools`, `tool_guide`       | no                        | Browse curated Lighthouse external tools and setup/workflow guides                              |
| `upgrade_tools`                  | no                        | Check upstream releases using TTL cache (`3`/`7`/`30`d) with offline fallback                   |
| `list_skills`                    | no                        | List progressive skills (`design-patterns`, `system-design`) and install status                 |
| `add_skill`, `upgrade_skills`    | only with `dryRun: false` | Preview or install/upgrade Zealakit-managed progressive skills without touching foreign skills  |

Rules: every path is relative to `--root` and resolved with symlinks followed — anything that escapes is refused. stdout carries only protocol messages. The server is implemented directly on JSON-RPC/stdio (no SDK dependency) on top of `zealakit/api`.
