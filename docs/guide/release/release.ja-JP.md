# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

`zealakit` を npm に公開するための手動で再現可能なプロセスです。

## 1. Prepare

1. `package.json` の `version` を更新します（semver、`beta` などのプレリリース識別子もサポートされています）。
2. ユーザーに影響する変更について、`CHANGELOG.md`、`README*.md`、および `docs/` 配下の参照ドキュメントを更新します。
3. サポートされているランタイム要件を確認します：
   - CLI には Node.js 22.12+
   - Nuxt テンプレート：Node.js 22.22+
   - Go テンプレート：Go 1.22+
   - Python テンプレート：Python 3.11+ および `uv`
4. `pnpm install --frozen-lockfile` を実行し、依存関係が変更された場合は lockfile をコミットします。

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

`test:go` と `test:python` は、`--require-toolchain` が指定されない限りローカルではクリーンにスキップされます。`test:pack` と `test:integration` は、パックされた tarball をワークスペース外にインストールします。

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

以下を確認します：

- `dist/index.js` が存在し実行可能であること。`dist/api.js` と `dist/types/` が存在すること。
- `README.md`、`README_VI.md`、`README_CN.md`、`LICENSE`、`templates/`、`recipes/`、`schema/`、`skills/` が含まれていること。
- `apps/`、`packages/`、`tests/`、`scripts/`、`monitor/`、`*.map` が含まれていないこと。
- `.cursor` シンボリックリンクや `node_modules` がパックされていないこと。
- `package.json` の `bin` が `./dist/index.js` を指していること。
- ランタイム依存関係が `workspace:*` を指していないこと。

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` は一時ディレクトリで同じフローを自動化します。

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

CLI フラグ（`--tag`、`--registry`、`--access`、`--target-dir`、`--otp`、`--allow-dirty`、`--skip-checks`、`--yes`）または環境変数（`NPM_PUBLISH_TAG`、`NPM_PUBLISH_REGISTRY`、`NPM_PUBLISH_ACCESS`、`NPM_PUBLISH_TARGET_DIR`、`NPM_PUBLISH_ALLOW_DIRTY`）で dist-tag、registry、access、パッケージディレクトリを上書きできます。トークンは決してコミットせず、`npm login` で認証してください。

公開スクリプトは、ダーティなワークツリー（`--allow-dirty` がない場合）、既に使用済みのバージョン、`workspace:*` ランタイム依存関係、および npm 認証の欠如を拒否します。

公開後：

```bash
git tag v<version>
git push origin v<version>
```
