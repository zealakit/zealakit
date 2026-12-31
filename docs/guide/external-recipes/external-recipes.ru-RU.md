# Внешние recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Внешние recipes живут вне Zealakit как папки **только с данными** — ничего внутри них не выполняется.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Формат

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` объявляет `id`, `name`, `category`, `supportedScopes`, необязательные `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, слияния пакетов (`npm`, `go.modules`, `python`) и `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }` или `{ file, marker, insert }`).

## Правила доверия и безопасности

- **Нулевое выполнение кода:** `finalize` и поля, похожие на код, отклоняются. Применяются только копирование файлов, слияния пакетов и текстовые преобразования.
- **Усиление пакетов и regex:** Lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare` и т. д.) и спецификаторы зависимостей не из реестра (git URL, tarball, `file:`, `github:`, `npm:`, сокращения репозитория) блокируются. Regex преобразований проверяются на шаблоны ReDoS.
- **Ограничения путей и архивов:** Символические ссылки в любом месте локальных папок или архивов отклоняются, вместе с абсолютными путями, путями с буквой диска Windows/обратной косой чертой или `..`. GitHub tarball обеспечивают `16 MiB` сжатых, `32 MiB` распакованных, `2,000` записей, таймаут `15s` и `redirect: "error"`.
- **Без подмены:** Внешние recipes не могут переопределять встроенные ID.
- **Явное одобрение и закрепление:** Интерактивные запуски спрашивают перед применением; `-y`, `--json`, `--dry-run`, `check`, `doctor` и `outdated` отказываются от незакэшированных загрузок GitHub без `--trust-external`. `zealakit.json` записывает `externalRecipes: [{ id, source, ref?, sha? }]`, закреплённые на commit SHA, с кэшем в `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
