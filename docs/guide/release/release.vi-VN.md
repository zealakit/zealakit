# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Quy trình thủ công, có thể lặp lại để phát hành `zealakit` lên npm.

## 1. Prepare

1. Tăng `version` trong `package.json` (semver; các định danh bản phát hành trước như `beta` đều được hỗ trợ).
2. Cập nhật `CHANGELOG.md`, `README*.md`, và tài liệu tham chiếu trong `docs/` cho các thay đổi hiển thị với người dùng.
3. Xác nhận các yêu cầu runtime được hỗ trợ:
   - Node.js 22.12+ cho CLI
   - Template Nuxt: Node.js 22.22+
   - Template Go: Go 1.22+
   - Template Python: Python 3.11+ và `uv`
4. Chạy `pnpm install --frozen-lockfile` và commit lockfile nếu các dependency thay đổi.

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

`test:go` và `test:python` sẽ bỏ qua một cách sạch sẽ ở môi trường local trừ khi truyền `--require-toolchain`. `test:pack` và `test:integration` cài đặt tarball đã đóng gói bên ngoài workspace.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Kiểm tra:

- `dist/index.js` tồn tại và có quyền thực thi; `dist/api.js` và `dist/types/` có mặt.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/`, và `skills/` có mặt.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/`, và `*.map` không có mặt.
- Không có symlink `.cursor` hoặc `node_modules` được đóng gói.
- `bin` trong `package.json` trỏ tới `./dist/index.js`.
- Không có runtime dependency nào trỏ tới `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` tự động hóa quy trình tương tự trong một thư mục tạm thời.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Ghi đè dist-tag, registry, access, hoặc thư mục package thông qua các cờ CLI (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) hoặc biến môi trường (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Không bao giờ commit token; hãy xác thực qua `npm login`.

Các script phát hành sẽ từ chối worktree bẩn (trừ khi dùng `--allow-dirty`), các phiên bản đã được sử dụng, runtime dependency `workspace:*`, và khi thiếu xác thực npm.

Sau khi phát hành:

```bash
git tag v<version>
git push origin v<version>
```
