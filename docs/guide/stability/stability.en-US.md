# Stability Contract (Draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit is in beta (`v1.0.0-beta.13`). This page lists what the stable `1.0.0` contract intends to preserve and the tests that pin each item today. Any breaking change requires a `CHANGELOG.md` **Breaking** entry in the same PR.

## Covered Contracts

| Contract | Pinned by | Update path |
| --- | --- | --- |
| CLI commands & flags (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Exit codes (`0` ok · `1` internal · `2` usage · `3` validation/security/check failure) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, `*-beta4` / `*-beta6` fixtures | Additive fields ok; new shape needs `schemaVersion: 2` |
| JSON envelopes (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Additive fields ok; removing/renaming required fields is breaking |
| Stack manifest (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | v1 manifests stay readable |
| Programmatic API (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` has **no** stability promise |
| MCP server (`zealakit mcp` — 17 tools) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | New tools are additive; renaming/removing is breaking |
| Ecosystem ids (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | New ecosystems are additive |
| Earlier beta project compatibility (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Never regenerate fixtures to hide a break |

Schemas validate each output _envelope_ (required keys, enums, types); `info` metadata payloads may grow additively.

## Rules

1. **Additive is free:** New commands, flags, optional JSON fields, recipes, and templates need no contract bump.
2. **Breaking needs a note:** Removing or renaming a command, flag, required field, exit code, or manifest field requires a `CHANGELOG.md` **Breaking** entry plus updated snapshots/schemas.
3. **Deprecate first:** Print a warning and document deprecated commands/flags for at least one prerelease before removal.
4. **Generated code is unpinned:** Template and recipe _contents_ evolve between releases; compare via `zealakit outdated` / `zealakit add`.

## Removed / Deprecated / Experimental

- **Removed (`1.0.0-beta.6`):** Project Discovery subsystem (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, `INFO_SCHEMA_VERSION` 4 fields, `ZealakitApiError`) and root `zealakit [name] -t ... -w ...` form (exits `2`, pointing to `zealakit create`). `zealakit --info` remains an alias of `zealakit info`.
- **Removed (Product Factory pivot):** `brainstorm` / `analytic` aliases (exit `2`, pointing to `zealakit analyze --focus brd|prd`).
- **Currently deprecated:** None.
- **Experimental:** None (optional `gpui-app` tracks pre-1.0 upstream GPUI; `bloom` tracks `~0.4.16`).
