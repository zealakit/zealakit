# Release Checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Manual, repeatable process for publishing Zealakit's 6 npm targets in topological order: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Prepare

1. Bump `version` in all 6 publishable manifests and internal lockstep packages.
2. Update `CHANGELOG.md` and affected EN/VI docs under `README.md` / `docs/`.
3. Confirm runtime baselines: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. Run `pnpm install --frozen-lockfile` and commit lockfile changes if any.

## 2. Validate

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

`test:go` and `test:python` skip cleanly unless `--require-toolchain` is passed.

## 3. Inspect the Tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Verify:

- `dist/index.js` is executable; `dist/api.js` and `dist/types/` are present.
- `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/`, and `skills/` are included.
- `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, `.cursor` symlinks, and `node_modules` are absent.
- `package.json` `bin` points to `./dist/index.js` and zero runtime dependencies use `workspace:*`.

## 4. Clean Install Smoke

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automates this in a temp directory.

## 5. Publish

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

Overrides: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (or `NPM_PUBLISH_*` env vars). Never commit tokens — use `npm login`. Scripts reject dirty worktrees (unless `--allow-dirty`), `workspace:*` runtime deps, and missing auth. A version already on the registry is skipped so the remaining targets can publish.

After publishing:

```bash
git tag v<version>
git push origin v<version>
```
