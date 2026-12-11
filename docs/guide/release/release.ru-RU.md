# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Ручной воспроизводимый процесс публикации `zealakit` в npm.

## 1. Prepare

1. Обновите `version` в `package.json` (semver; поддерживаются пререлизные идентификаторы, такие как `beta`).
2. Обновите `CHANGELOG.md`, `README*.md` и справочную документацию в `docs/` для изменений, видимых пользователям.
3. Подтвердите поддерживаемые требования к среде выполнения:
   - Node.js 22.12+ для CLI
   - Шаблон Nuxt: Node.js 22.22+
   - Шаблоны Go: Go 1.22+
   - Шаблоны Python: Python 3.11+ и `uv`
4. Запустите `pnpm install --frozen-lockfile` и закоммитьте lockfile, если зависимости изменились.

## 2. Validate

```bash
pnpm check
pnpm typecheck
pnpm build
pnpm check:exports
pnpm check:skills
pnpm docs:check
pnpm test
pnpm test:go --require-toolchain
pnpm test:python --require-toolchain
pnpm test:pack
pnpm test:integration
```

`test:go` и `test:python` локально корректно пропускаются, если не передан флаг `--require-toolchain`. `test:pack` и `test:integration` устанавливают собранный tarball за пределами рабочего пространства.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Проверьте:

- `dist/index.js` существует и является исполняемым; присутствуют `dist/api.js` и `dist/types/`.
- Присутствуют `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/` и `skills/`.
- Отсутствуют `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/` и `*.map`.
- Симлинки `.cursor` и `node_modules` не упакованы.
- Поле `bin` в `package.json` указывает на `./dist/index.js`.
- Ни одна runtime-зависимость не указывает на `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` автоматизирует тот же процесс во временной директории.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Переопределяйте dist-tag, registry, access или директорию пакета с помощью флагов CLI (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) или переменных окружения (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Никогда не коммитьте токены; проходите аутентификацию через `npm login`.

Скрипты публикации отклоняют грязное рабочее дерево (если не указан `--allow-dirty`), уже использованные версии, runtime-зависимости `workspace:*` и отсутствие аутентификации npm.

После публикации:

```bash
git tag v<version>
git push origin v<version>
```
