# Contributing to Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Troubleshoot](../troubleshoot/troubleshoot.en-US.md)

This page replaces the former root `README_DEV.md`. User docs start at the [README](https://github.com/zealakit/zealakit/blob/main/README.md) and the [user guides](../README.md).

## Repository layout

This pnpm monorepo prepares 6 publish targets: root `zealakit` plus `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia`, and `@zealakit/zlk-pack-3d`. `internal/*` and `packages/cli` stay private.

| Area | Path |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Core and API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Templates and recipes | `templates/`, `recipes/` |
| Schemas | `schema/` |
| User docs | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Metadata ownership

| Data                                          | Owner                                |
| --------------------------------------------- | ------------------------------------ |
| Scopes, categories, UI frameworks, ecosystems | `internal/core/src/constants/`       |
| Template and recipe registry                  | `packages/pack-coding/ecosystems/`   |
| `info --json` queries                         | `internal/core/src/info/`            |
| Compliance checks                             | `internal/core/src/project/check.ts` |
| CLI flags and package metadata                | `packages/cli/src/`                  |

`zealakit info --json` reads the live registry. Invalid filters exit `2`. This checkout reports schema version `5`, 31 templates, and 96 recipes.

## Docs and packaging

Public overview pages live under `docs/overview/`. `pnpm docs:check` validates that overview unit and its translations. The root tarball ships `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/`, and `skills/`. It does not ship maintainer notes.

Shared skills live in `recipes/_shared/`. Run `pnpm sync:skills` after editing them. `pnpm check:skills` verifies parity.

The beta.13 requirements are in the [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md). The contracts are in the [technical spec](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md).

## Editor and checks

Use Oxlint and Oxfmt. Type-aware checks run through `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

Release steps stay in the [release guide](../release/release.en-US.md). Publication needs a separate authorization. This page does not authorize it.
