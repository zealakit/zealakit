# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Manual, repeatable process for publishing `zealakit` to npm.

## 1. Prepare

1. Bump `version` in `package.json` (semver; prerelease ids such as `beta` are supported).
2. Update `CHANGELOG.md`, `README*.md`, and reference docs under `docs/` for user-visible changes.
3. Confirm the supported runtime requirements:
   - Node.js 22.12+ for the CLI
   - Nuxt template: Node.js 22.22+
   - Go templates: Go 1.22+
   - Python templates: Python 3.11+ and `uv`
4. Run `pnpm install --frozen-lockfile` and commit the lockfile if dependencies changed.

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

`test:go` and `test:python` skip cleanly locally unless `--require-toolchain` is passed. `test:pack` and `test:integration` install the packed tarball outside the workspace.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Check:

- `dist/index.js` exists and is executable; `dist/api.js` and `dist/types/` are present.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/`, and `skills/` are present.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/`, and `*.map` are absent.
- No `.cursor` symlinks or `node_modules` are packed.
- `package.json` `bin` points at `./dist/index.js`.
- No runtime dependency points at `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automates the same flow in a temporary directory.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Override dist-tag, registry, access, or package directory via CLI flags (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) or environment variables (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Never commit tokens; authenticate via `npm login`.

The publish scripts refuse dirty worktrees (unless `--allow-dirty`), already-used versions, `workspace:*` runtime dependencies, and missing npm authentication.

After publishing:

```bash
git tag v<version>
git push origin v<version>
```
