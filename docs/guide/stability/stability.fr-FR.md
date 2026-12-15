# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit est encore en bêta : rien ici n'est définitif, et aucune version stable n'est prévue dans ce cycle. Cette page répertorie ce qu'une future version stable entend conserver, ainsi que les tests qui verrouillent chaque élément **aujourd'hui**. D'ici là, le contrat peut évoluer — mais uniquement de manière délibérée : un changement qui casse un test de contrat nécessite une entrée **Breaking** dans `CHANGELOG.md` dans la même pull request.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| Commandes et drapeaux CLI (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` compare chaque `--help` avec `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` et examiner le diff |
| Codes de sortie `0` ok · `1` interne · `2` usage · `3` échec de validation/vérification | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `tests/fixtures/projects/*-beta4` et `*-beta6` | Les nouveaux champs sont additifs ; une forme différente nécessite `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Les champs additifs sont acceptés ; supprimer/renommer un champ requis est cassant |
| API programmatique : `@zealakit/core` et `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` verrouille les exports d'exécution | `./internal` n'a **aucune** promesse de stabilité |
| `zealakit.json` pour les stacks, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`) ; `recipe.json` (`schema/recipe.schema.json`) ; `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Les manifestes de projet v1 restent lisibles ; v2 n'apparaît qu'à la racine d'une stack |
| Noms d'outils MCP et poignée de main du protocole (`zealakit mcp` — 10 outils dont `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Les nouveaux outils sont additifs ; en renommer/supprimer un est cassant |
| Types et runtime de `zealakit/api` dans l'archive tarball empaquetée | `pnpm test:pack` (l'exécute et vérifie les types) | — |
| Identifiants d'écosystème (`node`, `go`, `python`) dans `zealakit.json`, `info --ecosystem` et les schémas | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | Les nouveaux écosystèmes sont additifs |
| Chemin de mise à niveau : les projets créés par une bêta antérieure continuent de fonctionner avec `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | Régénérer les fixtures uniquement pour ajouter une nouvelle bêta, jamais pour masquer une cassure |

Les schémas valident l'_enveloppe_ de chaque sortie (clés requises, énumérations, types). Les champs à l'intérieur des charges utiles de métadonnées `info` peuvent croître.

## Rules

1. **L'additif est libre.** Les nouvelles commandes, drapeaux, champs JSON optionnels, recettes et modèles ne nécessitent aucun changement de contrat.
2. **Le cassant nécessite une note.** Supprimer ou renommer une commande, un drapeau, un champ JSON requis, un code de sortie ou un champ de `zealakit.json` exige une entrée « Breaking » dans `CHANGELOG.md` et la mise à jour des snapshots/schémas dans le même changement.
3. **Déprécier avant de supprimer.** Une commande ou un drapeau déprécié affiche un avertissement et est documenté comme déprécié pendant au moins une bêta avant d'être supprimé.
4. **Le projet généré n'est pas couvert.** Le _contenu_ des modèles et des recettes change entre les versions ; utilisez `zealakit outdated` / `zealakit add` pour voir et appliquer les différences.

## Removed

- **Sous-système Project Discovery (`1.0.0-beta.6`) :** suppression de `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, des champs `INFO_SCHEMA_VERSION` 4 (`projectTypes`, `capabilities`, `discovery`) et de `ZealakitApiError`.
- `zealakit [name] -t … -w …` (la forme racine de scaffolding) — supprimée ; quitte avec `2` en pointant vers `zealakit create`. `zealakit --info` reste un alias de `zealakit info`.

## Currently deprecated

Rien.

## Experimental

Rien n'est marqué comme expérimental pour le moment.
