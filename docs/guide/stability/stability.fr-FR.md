# Contrat de stabilité (brouillon)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit est en beta (`v1.0.0-beta.13`). Cette page liste ce que le contrat stable `1.0.0` entend préserver et les tests qui épinglent chaque élément aujourd'hui. Tout changement cassant exige une entrée **Breaking** dans `CHANGELOG.md` dans la même PR.

## Contrats couverts

| Contrat | Épinglé par | Chemin de mise à jour |
| --- | --- | --- |
| Commandes et flags CLI (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Codes de sortie (`0` ok · `1` interne · `2` usage · `3` échec de validation/sécurité/check) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `*-beta4` / `*-beta6` | Les champs additifs sont acceptés ; une nouvelle forme a besoin de `schemaVersion: 2` |
| Enveloppes JSON (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Les champs additifs sont acceptés ; retirer/renommer des champs obligatoires est cassant |
| Manifest de stack (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Les manifests v1 restent lisibles |
| API programmatique (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` n'a **aucune** promesse de stabilité |
| Serveur MCP (`zealakit mcp` — 17 outils) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Les nouveaux outils sont additifs ; renommer/retirer est cassant |
| Id d'écosystème (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | Les nouveaux écosystèmes sont additifs |
| Compatibilité des projets beta antérieurs (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Ne régénérez jamais les fixtures pour cacher une rupture |

Les schémas valident chaque _enveloppe_ de sortie (clés obligatoires, enums, types) ; les charges utiles de métadonnées `info` peuvent croître de façon additive.

## Règles

1. **L'additif est libre :** Les nouvelles commandes, flags, champs JSON optionnels, recipes et templates n'ont pas besoin d'un relèvement de contrat.
2. **Le cassant a besoin d'une note :** Retirer ou renommer une commande, un flag, un champ obligatoire, un code de sortie ou un champ de manifest exige une entrée **Breaking** dans `CHANGELOG.md` plus des snapshots/schémas mis à jour.
3. **Déprécier d'abord :** Affichez un avertissement et documentez les commandes/flags dépréciés pendant au moins une prerelease avant le retrait.
4. **Le code généré n'est pas épinglé :** Les _contenus_ des templates et recipes évoluent entre les versions ; comparez via `zealakit outdated` / `zealakit add`.

## Retiré / Déprécié / Expérimental

- **Retiré (`1.0.0-beta.6`) :** Sous-système Project Discovery (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, champs `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) et forme racine `zealakit [name] -t ... -w ...` (se termine avec `2`, en pointant vers `zealakit create`). `zealakit --info` reste un alias de `zealakit info`.
- **Retiré (pivot Product Factory) :** Alias `brainstorm` / `analytic` (se terminent avec `2`, en pointant vers `zealakit analyze --focus brd|prd`).
- **Actuellement déprécié :** Aucun.
- **Expérimental :** Aucun (`gpui-app` optionnel suit GPUI pré-1.0 ; `bloom` suit `~0.4.16`).
