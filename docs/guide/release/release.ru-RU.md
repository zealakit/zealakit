# Чеклист релиза

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Ручной повторяемый процесс публикации 6 целей npm Zealakit в топологическом порядке: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Подготовка

1. Поднимите `version` во всех 6 публикуемых манифестах и внутренних пакетах lockstep.
2. Обновите `CHANGELOG.md` и затронутые документы EN/VI в `README.md` / `docs/`.
3. Подтвердите базовые runtime: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. Выполните `pnpm install --frozen-lockfile` и закоммитьте изменения lockfile, если они есть.

## 2. Проверка

```bash
pnpm check                  # oxlint --deny-warnings && oxfmt --check
pnpm typecheck              # all 18 tsconfig projects
pnpm build                  # sdk, packs, tsup CLI/API bundle
pnpm check:exports
pnpm check:skills
pnpm catalog:check
pnpm docs:check
pnpm test:security
pnpm test
pnpm test:go --require-toolchain
pnpm test:python --require-toolchain
pnpm test:pack
pnpm test:integration
```

`test:go` и `test:python` чисто пропускаются, если не передан `--require-toolchain`.

## 3. Осмотр tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Проверьте:

- `dist/index.js` исполняемый; `dist/api.js` и `dist/types/` присутствуют.
- `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/` и `skills/` включены.
- `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, символические ссылки `.cursor` и `node_modules` отсутствуют.
- `bin` в `package.json` указывает на `./dist/index.js`, и ни одна runtime-зависимость не использует `workspace:*`.

## 4. Дымовая чистая установка

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` автоматизирует это во временной директории.

## 5. Публикация

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

Переопределения: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (или переменные окружения `NPM_PUBLISH_*`). Никогда не коммитьте токены — используйте `npm login`. Скрипты отклоняют грязные рабочие деревья (если нет `--allow-dirty`), runtime-зависимости `workspace:*` и отсутствие аутентификации. Версия, уже находящаяся в реестре, пропускается, чтобы остальные цели могли быть опубликованы.

После публикации:

```bash
git tag v<version>
git push origin v<version>
```
