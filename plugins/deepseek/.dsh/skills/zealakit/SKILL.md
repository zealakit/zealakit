---
name: zealakit
description: Thin Zealakit Analytic-First Product Factory pointer for DeepSeek Harness (dsh).
---

# Zealakit (`dsh` Thin Wrapper)

Delegate all execution to the local `zealakit` CLI and MCP server (`zealakit mcp --root .`). Never duplicate templates, recipes, or heavy binaries here.

## Routing & Safety

1. Probe installed packs via `zealakit info --protocol --json` before invoking domain steps.
2. Honor Host-First Yielding: explicit `/zlk-*` forces Zealakit; natural prompts yield to equivalent host tools with a 1-line notice unless overridden.
3. Missing `@zealakit/zlk-pack-*`: never install silently. Grill the user once with `npm i -g @zealakit/zlk-pack-<id>`, host yield, or analytic-only continuation.
4. Keep changes inside the approved target workspace and run `zealakit check --strict --json` + `zealakit skill audit --json` before finishing.
