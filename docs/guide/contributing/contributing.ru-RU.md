# Участие в разработке Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Устранение неполадок](../troubleshoot/troubleshoot.ru-RU.md)

Эта страница заменяет прежний корневой `README_DEV.md`. Пользовательская документация начинается с [README](https://github.com/zealakit/zealakit/blob/main/README.md) и [руководств пользователя](../README.md).

## Структура репозитория

Этот pnpm monorepo готовит 6 целей публикации: корневой `zealakit` плюс `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` и `@zealakit/zlk-pack-3d`. `internal/*` и `packages/cli` остаются private.

| Область | Путь |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Core и API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Templates и recipes | `templates/`, `recipes/` |
| Схемы | `schema/` |
| Пользовательская документация | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Владение метаданными

| Данные                                      | Владелец                             |
| ------------------------------------------- | ------------------------------------ |
| Scope, категории, UI-фреймворки, экосистемы | `internal/core/src/constants/`       |
| Реестр templates и recipes                  | `packages/pack-coding/ecosystems/`   |
| Запросы `info --json`                       | `internal/core/src/info/`            |
| Проверки соответствия                       | `internal/core/src/project/check.ts` |
| Флаги CLI и метаданные пакета               | `packages/cli/src/`                  |

`zealakit info --json` читает живой реестр. Недействительные фильтры завершаются с кодом `2`. Этот checkout сообщает schema version `5`, 31 template и 96 recipes.

## Документация и упаковка

Публичные страницы обзора находятся в `docs/overview/`. `pnpm docs:check` проверяет этот unit обзора и его переводы. Корневой tarball поставляет `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` и `skills/`. Он не поставляет заметки сопровождающего.

Общие skills находятся в `recipes/_shared/`. После их правки выполните `pnpm sync:skills`. `pnpm check:skills` проверяет совпадение.

Требования beta.13 находятся в [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md). Контракты находятся в [технической спецификации](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md).

## Редактор и проверки

Используйте Oxlint и Oxfmt. Проверки с учётом типов выполняются через `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

Шаги релиза остаются в [руководстве по релизу](../release/release.ru-RU.md). Публикация требует отдельного разрешения. Эта страница его не даёт.
