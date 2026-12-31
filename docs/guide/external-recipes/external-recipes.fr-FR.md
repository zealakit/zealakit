# Recipes externes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Les recipes externes vivent hors de Zealakit sous forme de dossiers **uniquement données** — rien à l'intérieur ne s'exécute.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Format

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` déclare `id`, `name`, `category`, `supportedScopes`, les champs optionnels `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, les fusions de paquets (`npm`, `go.modules`, `python`), et `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }`, ou `{ file, marker, insert }`).

## Règles de confiance et de sécurité

- **Zéro exécution de code :** `finalize` et les champs de type code sont rejetés. Seuls les copies de fichiers, les fusions de paquets et les transformations de texte s'appliquent.
- **Durcissement des paquets et des regex :** Les scripts de cycle de vie (`preinstall`, `install`, `postinstall`, `prepare`, etc.) et les spécificateurs de dépendance hors registre (URL git, tarballs, `file:`, `github:`, `npm:`, raccourcis de dépôt) sont bloqués. Les regex de transformation sont vérifiées contre les motifs ReDoS.
- **Limites de chemin et d'archive :** Les symlinks n'importe où dans les dossiers locaux ou les archives sont rejetés, ainsi que les chemins absolus, les lecteurs/barres obliques inverses Windows, ou les chemins `..`. Les tarballs GitHub imposent `16 MiB` compressé, `32 MiB` extrait, `2,000` entrées, un délai de `15s` et `redirect: "error"`.
- **Pas de masquage :** Les recipes externes ne peuvent pas remplacer les ID intégrés.
- **Approbation explicite et épinglage :** Les exécutions interactives demandent avant d'appliquer ; `-y`, `--json`, `--dry-run`, `check`, `doctor` et `outdated` refusent les récupérations GitHub non mises en cache sans `--trust-external`. `zealakit.json` enregistre `externalRecipes: [{ id, source, ref?, sha? }]` épinglé au SHA du commit, mis en cache sous `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
