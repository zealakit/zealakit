# Zealakit Thin Plugin for Claude Code

Zero-duplication wrapper invoking the local `zealakit` CLI and MCP server (`zealakit mcp --root .`). Templates, recipes, and heavy binaries are never bundled in this plugin.

## Install & Reload

- Requires `zealakit` (`>=1.0.0-beta.13`) on your machine.
- Default update policy is `notify` (no silent auto-updates).
- After upgrading this plugin wrapper, run `/reload-plugins` in Claude Code.

## Release Checklist (Maintainers)

1. Bump SemVer in `.claude-plugin/plugin.json` and the marketplace manifest whenever slash-command shims change so marketplace updates trigger cleanly.
2. Pack patch/minor updates (`@zealakit/zlk-pack-*`) do not require bumping this plugin.
