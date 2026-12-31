# 发布检查清单

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

按拓扑顺序发布 Zealakit 的 6 个 npm 目标的手动、可重复流程：**`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**。

## 1. 准备

1. 在全部 6 个可发布 manifest 和内部 lockstep 包中提升 `version`。
2. 更新 `CHANGELOG.md`，以及 `README.md` / `docs/` 下受影响的 EN/VI 文档。
3. 确认运行时基线：Node.js `22.12+`（Nuxt `22.22+`）、Go `1.22+`、Python `3.11+` + `uv`、Rust（`rustup`/`cargo`）、Godot `4.x`。
4. 运行 `pnpm install --frozen-lockfile`，如有 lockfile 变更则提交。

## 2. 校验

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

除非传入 `--require-toolchain`，`test:go` 和 `test:python` 会干净地跳过。

## 3. 检查 Tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

确认：

- `dist/index.js` 可执行；存在 `dist/api.js` 和 `dist/types/`。
- 包含 `README.md`、`LICENSE`、`NOTICE`、`templates/LICENSE`、`recipes/LICENSE`、`templates/`、`recipes/`、`schema/` 和 `skills/`。
- 不存在 `packages/`、`internal/`、`tests/`、`scripts/`、`monitor/`、`*.map`、`.cursor` 符号链接和 `node_modules`。
- `package.json` 的 `bin` 指向 `./dist/index.js`，并且零个运行时依赖使用 `workspace:*`。

## 4. 干净安装冒烟

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` 会在临时目录中自动完成这一步。

## 5. 发布

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

覆盖项：`--tag`、`--registry`、`--access`、`--target-dir`、`--otp`、`--allow-dirty`、`--skip-checks`、`--yes`（或 `NPM_PUBLISH_*` 环境变量）。绝不提交 token — 使用 `npm login`。脚本会拒绝脏工作树（除非 `--allow-dirty`）、`workspace:*` 运行时依赖，以及缺失的认证。注册表上已有的版本会被跳过，其余目标继续发布。

发布之后：

```bash
git tag v<version>
git push origin v<version>
```
