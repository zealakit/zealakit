# Externe recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Externe recipes liegen außerhalb von Zealakit als **datenreine** Ordner — darin wird nichts ausgeführt.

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

`recipe.json` deklariert `id`, `name`, `category`, `supportedScopes`, optionales `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, Paketzusammenführungen (`npm`, `go.modules`, `python`) und `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }` oder `{ file, marker, insert }`).

## Vertrauens- und Sicherheitsregeln

- **Keine Codeausführung:** `finalize` und codeartige Felder werden abgelehnt. Es gelten nur Dateikopien, Paketzusammenführungen und Texttransformationen.
- **Paket- und Regex-Härtung:** Lifecycle-Skripte (`preinstall`, `install`, `postinstall`, `prepare` usw.) und Nicht-Registry-Abhängigkeitsspezifizierer (Git-URLs, Tarballs, `file:`, `github:`, `npm:`, Repo-Kurzformen) sind blockiert. Transform-Regexes werden gegen ReDoS-Muster geprüft.
- **Pfad- und Archivgrenzen:** Symlinks irgendwo in lokalen Ordnern oder Archiven werden abgelehnt, ebenso absolute, Windows-Laufwerks-/Backslash- oder `..`-Pfade. GitHub-Tarballs erzwingen `16 MiB` komprimiert, `32 MiB` entpackt, `2,000` Einträge, `15s` Timeout und `redirect: "error"`.
- **Kein Überschatten:** Externe recipes können eingebaute IDs nicht überschreiben.
- **Explizite Freigabe und Pinning:** Interaktive Läufe fragen vor dem Anwenden; `-y`, `--json`, `--dry-run`, `check`, `doctor` und `outdated` lehnen uncached GitHub-Abrufe ohne `--trust-external` ab. `zealakit.json` zeichnet `externalRecipes: [{ id, source, ref?, sha? }]` auf, gepinnt auf den Commit-SHA, zwischengespeichert unter `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
