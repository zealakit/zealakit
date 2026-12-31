# リリースチェックリスト

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Zealakit の 6 つの npm 対象をトポロジ順に公開する、手動で繰り返せる手順です: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**。

## 1. 準備

1. 公開可能な 6 つの manifest と、内部の lockstep package すべての `version` を上げる。
2. `CHANGELOG.md` と、影響する `README.md` / `docs/` 配下の EN/VI 文書を更新する。
3. ランタイムの基準を確認する: Node.js `22.12+`（Nuxt `22.22+`）、Go `1.22+`、Python `3.11+` + `uv`、Rust（`rustup`/`cargo`）、Godot `4.x`。
4. `pnpm install --frozen-lockfile` を実行し、lockfile に変更があれば commit する。

## 2. 検証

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

`test:go` と `test:python` は、`--require-toolchain` を渡さない限り問題なくスキップします。

## 3. tarball を確認する

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

確認すること:

- `dist/index.js` が実行可能であること。`dist/api.js` と `dist/types/` があること。
- `README.md`、`LICENSE`、`NOTICE`、`templates/LICENSE`、`recipes/LICENSE`、`templates/`、`recipes/`、`schema/`、`skills/` が含まれていること。
- `packages/`、`internal/`、`tests/`、`scripts/`、`monitor/`、`*.map`、`.cursor` symlink、`node_modules` がないこと。
- `package.json` の `bin` が `./dist/index.js` を指し、ランタイム依存に `workspace:*` を使うものがないこと。

## 4. クリーンインストールのスモーク

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` は、これを一時ディレクトリで自動化します。

## 5. 公開

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

上書き: `--tag`、`--registry`、`--access`、`--target-dir`、`--otp`、`--allow-dirty`、`--skip-checks`、`--yes`（または `NPM_PUBLISH_*` 環境変数）。トークンは決して commit しないでください。`npm login` を使います。スクリプトは dirty な worktree（`--allow-dirty` がない限り）、`workspace:*` のランタイム依存、認証不足を拒否します。レジストリに既にあるバージョンはスキップし、残りの対象の公開を続けます。

公開のあと:

```bash
git tag v<version>
git push origin v<version>
```
