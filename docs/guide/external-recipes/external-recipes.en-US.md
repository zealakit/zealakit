# External Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

External recipes live outside Zealakit as **data-only** folders — nothing inside them executes.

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

`recipe.json` declares `id`, `name`, `category`, `supportedScopes`, optional `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, package merges (`npm`, `go.modules`, `python`), and `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }`, or `{ file, marker, insert }`).

## Trust & Security Rules

- **Zero code execution:** `finalize` and code-like fields are rejected. Only file copies, package merges, and text transforms apply.
- **Package & regex hardening:** Lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare`, etc.) and non-registry dependency specifiers (git URLs, tarballs, `file:`, `github:`, `npm:`, repo shorthands) are blocked. Transform regexes are checked against ReDoS patterns.
- **Path & archive limits:** Symlinks anywhere in local folders or archives are rejected, along with absolute, Windows drive/backslash, or `..` paths. GitHub tarballs enforce `16 MiB` compressed, `32 MiB` extracted, `2,000` entries, `15s` timeout, and `redirect: "error"`.
- **No shadowing:** External recipes cannot override built-in IDs.
- **Explicit approval & pinning:** Interactive runs prompt before applying; `-y`, `--json`, `--dry-run`, `check`, `doctor`, and `outdated` refuse uncached GitHub fetches without `--trust-external`. `zealakit.json` records `externalRecipes: [{ id, source, ref?, sha? }]` pinned to commit SHA, cached under `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
