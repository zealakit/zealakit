# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

将 `zealakit` 发布到 npm 的手动、可重复流程。

## 1. Prepare

1. 在 `package.json` 中递增 `version`（支持 semver；支持诸如 `beta` 等预发布标识）。
2. 为用户可见的变更更新 `CHANGELOG.md`、`README*.md` 以及 `docs/` 下的参考文档。
3. 确认受支持的运行时要求：
   - CLI 需要 Node.js 22.12+
   - Nuxt 模板：Node.js 22.22+
   - Go 模板：Go 1.22+
   - Python 模板：Python 3.11+ 和 `uv`
4. 运行 `pnpm install --frozen-lockfile`，如果依赖项有变更则提交 lockfile。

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

除非传入 `--require-toolchain`，否则 `test:go` 和 `test:python` 在本地会干净地跳过。`test:pack` 和 `test:integration` 会在工作区之外安装打包后的 tarball。

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

检查：

- `dist/index.js` 存在且可执行；`dist/api.js` 和 `dist/types/` 存在。
- `README.md`、`README_VI.md`、`README_CN.md`、`LICENSE`、`templates/`、`recipes/`、`schema/` 和 `skills/` 存在。
- `apps/`、`packages/`、`tests/`、`scripts/`、`monitor/` 和 `*.map` 不存在。
- 没有打包 `.cursor` 符号链接或 `node_modules`。
- `package.json` 的 `bin` 指向 `./dist/index.js`。
- 没有运行时依赖指向 `workspace:*`。

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` 会在临时目录中自动执行相同的流程。

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

可通过 CLI 标志（`--tag`、`--registry`、`--access`、`--target-dir`、`--otp`、`--allow-dirty`、`--skip-checks`、`--yes`）或环境变量（`NPM_PUBLISH_TAG`、`NPM_PUBLISH_REGISTRY`、`NPM_PUBLISH_ACCESS`、`NPM_PUBLISH_TARGET_DIR`、`NPM_PUBLISH_ALLOW_DIRTY`）覆盖 dist-tag、registry、access 或包目录。切勿提交令牌；请通过 `npm login` 进行身份验证。

发布脚本会拒绝脏工作区（除非指定 `--allow-dirty`）、已使用过的版本、`workspace:*` 运行时依赖以及缺少 npm 身份验证的情况。

发布后：

```bash
git tag v<version>
git push origin v<version>
```
