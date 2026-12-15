# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Рецепт может располагаться вне набора как папка с **данными** — внутри него ничего не выполняется.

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

`recipe.json` объявляет `id`, `name`, `category`, `supportedScopes`, необязательные `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules` или `python` (`dependencies`, `devDependencies`, `dev`), а также `transforms` — для каждого шаблона: `{ file, pattern, flags, replacement }`, `{ file, append }` или `{ file, marker, insert }`. Передайте `--ecosystem python` (или `go`) в `zealakit recipe init` при создании рецептов не для Node.

## Trust rules

- **Код не выполняется.** `finalize` и любые поля с кодом отклоняются; применяются только файлы, слияние пакетов и текстовые преобразования.
- **Усиленная защита пакетов и преобразований.** Скрипты жизненного цикла npm (`preinstall`, `install`, `postinstall`, `prepare` и т. д.) и спецификаторы зависимостей вне реестра (git-URL, архивы tarball, `file:`, `github:`, `npm:`, сокращённые имена репозиториев) блокируются; регулярные выражения преобразований проверяются на шаблоны ReDoS (вложенные квантификаторы и обратные ссылки).
- **Ограничения архивов и безопасность путей.** Символические ссылки в любом месте папки (или в загруженном архиве) отклоняются; архивы с абсолютными путями, дисками/обратными слэшами Windows или `..` отклоняются. Загрузка архивов GitHub ограничена 16 MiB в сжатом виде, 32 MiB после распаковки, 2 000 записями и таймаутом 15 с. Все операции записи по-прежнему проходят обычные проверки подготовки (staging).
- Внешний рецепт никогда не может заменить встроенный id.
- Вы всегда видите источник (а для GitHub — SHA коммита, в который разрешилась ссылка ref). Интерактивные запуски запрашивают подтверждение; `-y`, `--json`, `--dry-run`, `check`, `doctor` и `outdated` не загружают некэшированные источники GitHub по сети, если не передан флаг `--trust-external`.
- `zealakit.json` записывает `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor` и `outdated` повторно разрешают их (источники GitHub закрепляются за записанным SHA).
- Источники GitHub кэшируются в `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
