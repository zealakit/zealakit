# Контракт стабильности (черновик)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit находится в бете (`v1.0.0-beta.13`). Эта страница перечисляет, что стабильный контракт `1.0.0` намерен сохранить, и тесты, которые сегодня закрепляют каждый пункт. Любое ломающее изменение требует записи **Breaking** в `CHANGELOG.md` в том же PR.

## Покрытые контракты

| Контракт | Закреплён | Путь обновления |
| --- | --- | --- |
| Команды и флаги CLI (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Коды выхода (`0` ok · `1` internal · `2` usage · `3` validation/security/check failure) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `*-beta4` / `*-beta6` | Добавочные поля допустимы; новая форма требует `schemaVersion: 2` |
| JSON-конверты (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Добавочные поля допустимы; удаление/переименование обязательных полей ломает совместимость |
| Манифест стека (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Манифесты v1 остаются читаемыми |
| Программный API (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | У `./internal` **нет** обещания стабильности |
| MCP server (`zealakit mcp` — 17 tools) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Новые tools добавляются; переименование/удаление ломает совместимость |
| Id экосистем (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | Новые экосистемы добавляются |
| Совместимость проектов более ранней беты (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Никогда не пересоздавайте fixtures, чтобы скрыть поломку |

Схемы проверяют каждый выходной _конверт_ (обязательные ключи, enum, типы); полезные нагрузки метаданных `info` могут расти добавочно.

## Правила

1. **Добавление бесплатно:** Новые команды, флаги, необязательные JSON-поля, recipes и templates не требуют повышения контракта.
2. **Поломка требует записи:** Удаление или переименование команды, флага, обязательного поля, кода выхода или поля манифеста требует записи **Breaking** в `CHANGELOG.md` плюс обновлённых снимков/схем.
3. **Сначала устаревание:** Печатайте предупреждение и документируйте устаревшие команды/флаги хотя бы на один prerelease до удаления.
4. **Сгенерированный код не закреплён:** _Содержимое_ templates и recipes меняется между релизами; сравнивайте через `zealakit outdated` / `zealakit add`.

## Удалено / устарело / экспериментально

- **Удалено (`1.0.0-beta.6`):** Подсистема Project Discovery (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, поля `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) и корневая форма `zealakit [name] -t ... -w ...` (завершается с кодом `2`, указывая на `zealakit create`). `zealakit --info` остаётся псевдонимом `zealakit info`.
- **Удалено (поворот Product Factory):** псевдонимы `brainstorm` / `analytic` (код `2`, указывающие на `zealakit analyze --focus brd|prd`).
- **Сейчас устарело:** Нет.
- **Экспериментально:** Нет (необязательный `gpui-app` следует pre-1.0 upstream GPUI; `bloom` следует `~0.4.16`).
