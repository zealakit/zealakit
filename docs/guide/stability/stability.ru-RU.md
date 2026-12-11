# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit всё ещё находится в бета-версии: здесь нет ничего окончательного, и в этом цикле стабильный релиз не планируется. На этой странице перечислено то, что будущий стабильный релиз намерен сохранить, и тесты, которые фиксируют каждый пункт **сегодня**. До тех пор контракт может меняться — но только намеренно: изменение, ломающее контрактный тест, требует записи **Breaking** в `CHANGELOG.md` в том же pull request.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| Команды и флаги CLI (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` сравнивает каждый `--help` с `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` и просмотр diff |
| Коды выхода `0` ок · `1` внутренняя ошибка · `2` ошибка использования · `3` ошибка валидации/проверки | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, фикстуры `tests/fixtures/projects/*-beta4` и `*-beta6` | Новые поля добавляются аддитивно; другая форма требует `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Аддитивные поля допустимы; удаление/переименование обязательного поля — ломающее изменение |
| Программный API: `@zealakit/core` и `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` фиксирует экспорты времени выполнения | `./internal` **не** имеет гарантий стабильности |
| `zealakit.json` для стеков, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`); `recipe.json` (`schema/recipe.schema.json`); `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Манифесты проектов v1 остаются читаемыми; v2 появляется только в корне стека |
| Имена инструментов MCP и рукопожатие протокола (`zealakit mcp` — 10 инструментов, включая `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Новые инструменты аддитивны; переименование/удаление одного — ломающее изменение |
| Типы и рантайм `zealakit/api` в упакованном tarball | `pnpm test:pack` (запускает и проверяет типы) | — |
| Идентификаторы экосистем (`node`, `go`, `python`) в `zealakit.json`, `info --ecosystem` и схемах | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | Новые экосистемы аддитивны |
| Путь обновления: проекты, созданные ранней бетой, продолжают работать с `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | Перегенерируйте фикстуры только для добавления новой беты, никогда для сокрытия поломки |

Схемы валидируют _оболочку_ каждого вывода (обязательные ключи, перечисления, типы). Поля внутри полезных нагрузок метаданных `info` могут расширяться.

## Rules

1. **Аддитивные изменения свободны.** Новые команды, флаги, необязательные поля JSON, рецепты и шаблоны не требуют изменения контракта.
2. **Ломающие изменения требуют заметки.** Удаление или переименование команды, флага, обязательного поля JSON, кода выхода или поля `zealakit.json` требует записи "Breaking" в `CHANGELOG.md` и обновлённых снимков/схем в том же изменении.
3. **Объявление устаревшим перед удалением.** Устаревшая команда или флаг выводит предупреждение и документируется как устаревшая минимум на одну бету перед удалением.
4. **Сгенерированный проект не покрывается.** _Содержимое_ шаблонов и рецептов меняется между релизами; используйте `zealakit outdated` / `zealakit add` для просмотра и применения отличий.

## Removed

- **Подсистема Project Discovery (`1.0.0-beta.6`):** удалены `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, поля `INFO_SCHEMA_VERSION` 4 (`projectTypes`, `capabilities`, `discovery`) и `ZealakitApiError`.
- `zealakit [name] -t … -w …` (корневая форма скаффолдинга) — удалена; завершается с кодом `2` и указанием на `zealakit create`. `zealakit --info` остаётся псевдонимом `zealakit info`.

## Currently deprecated

Ничего.

## Experimental

Сейчас ничто не помечено как экспериментальное.
