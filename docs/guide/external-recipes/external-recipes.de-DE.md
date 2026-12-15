# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Ein Recipe kann außerhalb des Kits als **Daten**-Ordner liegen — darin wird nichts ausgeführt.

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

`recipe.json` deklariert `id`, `name`, `category`, `supportedScopes`, optional `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules` oder `python` (`dependencies`, `devDependencies`, `dev`) sowie `transforms` — pro Template: `{ file, pattern, flags, replacement }`, `{ file, append }` oder `{ file, marker, insert }`. Übergeben Sie `--ecosystem python` (oder `go`) an `zealakit recipe init`, wenn Sie Nicht-Node-Recipes erstellen.

## Trust rules

- **Es wird kein Code ausgeführt.** `finalize` und jedes codeähnliche Feld werden abgelehnt; es werden nur Dateien, Paket-Zusammenführungen und Texttransformationen angewendet.
- **Paket- und Transformationshärtung.** npm-Lifecycle-Skripte (`preinstall`, `install`, `postinstall`, `prepare` usw.) und Nicht-Registry-Abhängigkeitsspezifizierer (Git-URLs, Tarballs, `file:`, `github:`, `npm:`, Repo-Kurzformen) werden blockiert; Transformations-Regexes werden auf ReDoS-Muster (verschachtelte Quantifizierer und Rückverweise) geprüft.
- **Archivlimits und Pfadsicherheit.** Symbolische Links überall im Ordner (oder in einem heruntergeladenen Archiv) werden abgelehnt; Archive mit absoluten Pfaden, Windows-Laufwerken/Backslashes oder `..`-Pfaden werden verweigert. GitHub-Archivabrufe erzwingen Limits von 16 MiB komprimiert, 32 MiB entpackt, 2.000 Einträgen und einem Timeout von 15s. Alle Schreibvorgänge durchlaufen weiterhin die normalen Staging-Prüfungen.
- Ein externes Recipe kann niemals eine integrierte id ersetzen.
- Sie sehen immer die Quelle (und bei GitHub den Commit-SHA, auf den die Ref aufgelöst wurde). Interaktive Läufe fragen nach einer Bestätigung; `-y`, `--json`, `--dry-run`, `check`, `doctor` und `outdated` rufen keine uncached GitHub-Quellen über das Netzwerk ab, sofern nicht `--trust-external` übergeben wird.
- `zealakit.json` speichert `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor` und `outdated` lösen sie erneut auf (GitHub-Quellen sind auf den gespeicherten SHA gepinnt).
- GitHub-Quellen werden unter `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`) zwischengespeichert.
