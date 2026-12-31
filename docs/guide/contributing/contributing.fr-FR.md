# Contribuer à Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Dépannage](../troubleshoot/troubleshoot.fr-FR.md)

Cette page remplace l'ancien `README_DEV.md` racine. La documentation utilisateur commence au [README](https://github.com/zealakit/zealakit/blob/main/README.md) et aux [guides utilisateur](../README.md).

## Organisation du dépôt

Ce monorepo pnpm prépare 6 cibles de publication : `zealakit` à la racine plus `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` et `@zealakit/zlk-pack-3d`. `internal/*` et `packages/cli` restent privés.

| Zone | Chemin |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Cœur et API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Templates et recipes | `templates/`, `recipes/` |
| Schémas | `schema/` |
| Documentation utilisateur | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Propriété des métadonnées

| Donnée                                          | Propriétaire                         |
| ----------------------------------------------- | ------------------------------------ |
| Portées, catégories, frameworks UI, écosystèmes | `internal/core/src/constants/`       |
| Registre des templates et recipes               | `packages/pack-coding/ecosystems/`   |
| Requêtes `info --json`                          | `internal/core/src/info/`            |
| Contrôles de conformité                         | `internal/core/src/project/check.ts` |
| Flags CLI et métadonnées de paquet              | `packages/cli/src/`                  |

`zealakit info --json` lit le registre en direct. Les filtres invalides se terminent avec `2`. Ce checkout rapporte la version de schéma `5`, 31 templates et 96 recipes.

## Documentation et empaquetage

Les pages d'aperçu publiques se trouvent sous `docs/overview/`. `pnpm docs:check` valide cette unité d'aperçu et ses traductions. Le tarball racine livre `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` et `skills/`. Il ne livre pas les notes mainteneur.

Les skills partagés se trouvent dans `recipes/_shared/`. Exécutez `pnpm sync:skills` après les avoir modifiés. `pnpm check:skills` vérifie la parité.

Les exigences beta.13 sont dans le [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md). Les contrats sont dans la [spécification technique](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md).

## Éditeur et contrôles

Utilisez Oxlint et Oxfmt. Les contrôles tenant compte des types s'exécutent via `pnpm typecheck`.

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

Les étapes de publication restent dans le [guide de publication](../release/release.fr-FR.md). La publication a besoin d'une autorisation séparée. Cette page ne l'autorise pas.
