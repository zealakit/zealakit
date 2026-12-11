# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Une recette peut résider en dehors du kit sous forme d'un dossier de **données** — rien n'y est exécuté.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder
zealakit recipe validate ./acme-auth      # schema + stage it on every compatible template
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Format

```
acme-auth/
  recipe.json          # data form of a recipe (schema/recipe.schema.json)
  shared/              # copied into every project (like built-in recipes)
  overlays/<template>/ # per-template files
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` déclare `id`, `name`, `category`, `supportedScopes`, les champs optionnels `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules`, ou `python` (`dependencies`, `devDependencies`, `dev`), ainsi que `transforms` — par modèle : `{ file, pattern, flags, replacement }`, `{ file, append }` ou `{ file, marker, insert }`. Passez `--ecosystem python` (ou `go`) à `zealakit recipe init` lors de la création de recettes non-Node.

## Trust rules

- **Aucun code n'est exécuté.** `finalize` et tout champ ressemblant à du code sont rejetés ; seuls les fichiers, les fusions de paquets et les transformations de texte sont appliqués.
- **Durcissement des paquets et des transformations.** Les scripts de cycle de vie npm (`preinstall`, `install`, `postinstall`, `prepare`, etc.) et les spécificateurs de dépendances hors registre (URLs git, tarballs, `file:`, `github:`, `npm:`, raccourcis de dépôt) sont bloqués ; les expressions régulières de transformation sont vérifiées contre les motifs ReDoS (quantificateurs imbriqués et références arrière).
- **Limites d'archive et sécurité des chemins.** Les liens symboliques n'importe où dans le dossier (ou dans une archive téléchargée) sont rejetés ; les archives contenant des chemins absolus, des lecteurs/antislashs Windows ou `..` sont refusées. Les récupérations d'archives GitHub appliquent des limites de 16 MiB compressés, 32 MiB extraits, 2 000 entrées et un délai d'expiration de 15s. Toutes les écritures passent toujours par les vérifications normales de préparation.
- Une recette externe ne peut jamais remplacer un id intégré.
- Vous voyez toujours la source (et, pour GitHub, le SHA de commit vers lequel la référence a été résolue). Les exécutions interactives demandent confirmation ; `-y`, `--json`, `--dry-run`, `check`, `doctor` et `outdated` ne récupèrent pas les sources GitHub non mises en cache sur le réseau sauf si `--trust-external` est passé.
- `zealakit.json` enregistre `externalRecipes: [{ id, source, ref?, sha? }]` ; `add`, `check`, `doctor` et `outdated` les résolvent à nouveau (les sources GitHub sont épinglées au SHA enregistré).
- Les sources GitHub sont mises en cache dans `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
