# Zealakit Thin Plugin for DeepSeek Harness (`dsh`)

Zero-duplication harness wrapper delegating to the local `zealakit` CLI and MCP server (`zealakit mcp --root .`). The bundle also registers `/zlk-analyze` and the other `/zlk-*` stage commands. Templates, recipes, and heavy binaries are never bundled in this plugin.

## Usage & Pack Checks

- Requires `zealakit` (`>=1.0.0-beta.13`).
- Probe installed packs via `zealakit info --protocol --json` before invoking domain steps.
- If a required `@zealakit/zlk-pack-*` package is missing, grill the user once with concrete install options (`npm i -g @zealakit/zlk-pack-<id>`); never install silently.
- Default update policy is `notify`. Pack patch/minor updates do not require updating this plugin wrapper.
