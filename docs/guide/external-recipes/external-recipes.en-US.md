# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

A recipe can live outside the kit as a folder of **data** — nothing in it runs.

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

`recipe.json` declares `id`, `name`, `category`, `supportedScopes`, optional `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules`, or `python` (`dependencies`, `devDependencies`, `dev`), and `transforms` — per template: `{ file, pattern, flags, replacement }`, `{ file, append }` or `{ file, marker, insert }`. Pass `--ecosystem python` (or `go`) to `zealakit recipe init` when authoring non-Node recipes.

## Trust rules

- **No code runs.** `finalize` and any code-like field are rejected; only files, package merges and text transforms are applied.
- **Package and transform hardening.** npm lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare`, etc.) and non-registry dependency specifiers (git URLs, tarballs, `file:`, `github:`, `npm:`, repo shorthands) are blocked; transform regexes are checked against ReDoS patterns (nested quantifiers and backreferences).
- **Archive limits and path safety.** Symbolic links anywhere in the folder (or in a downloaded archive) are rejected; archives with absolute, Windows drive/backslash, or `..` paths are refused. GitHub archive fetches enforce limits of 16 MiB compressed, 32 MiB extracted, 2,000 entries, and a 15s timeout. All writes still go through the normal staging checks.
- An external recipe can never replace a built-in id.
- You always see the source (and, for GitHub, the commit SHA the ref resolved to). Interactive runs ask to confirm; `-y`, `--json`, `--dry-run`, `check`, `doctor`, and `outdated` do not fetch uncached GitHub sources over the network unless `--trust-external` is passed.
- `zealakit.json` records `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor`, and `outdated` re-resolve them (GitHub sources are pinned to the recorded SHA).
- GitHub sources are cached under `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
