# Release Checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Quy trình thủ công, lặp lại được để phát hành 6 gói npm của Zealakit theo đúng thứ tự phụ thuộc: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Chuẩn bị

1. Tăng `version` trên cả 6 manifest phát hành và các gói nội bộ lockstep.
2. Cập nhật `CHANGELOG.md` và các tài liệu EN/VI bị ảnh hưởng trong `README.md` / `docs/`.
3. Xác nhận phiên bản runtime: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. Chạy `pnpm install --frozen-lockfile` và commit lockfile nếu thay đổi.

## 2. Kiểm tra

```bash
pnpm check                  # oxlint --deny-warnings && oxfmt --check
pnpm typecheck              # đủ 18 dự án tsconfig
pnpm build                  # sdk, các pack, bundle tsup CLI/API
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

`test:go` và `test:python` tự bỏ qua nếu không truyền `--require-toolchain`.

## 3. Kiểm tra tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Xác nhận:

- `dist/index.js` thực thi được; có mặt `dist/api.js` và `dist/types/`.
- Có mặt `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/`, và `skills/`.
- Không có `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, symlink `.cursor` hay `node_modules`.
- `package.json` `bin` trỏ tới `./dist/index.js` và không có dependency nào dùng `workspace:*`.

## 4. Cài đặt sạch thử nghiệm

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` tự động hóa bước này trong thư mục tạm.

## 5. Phát hành

```bash
pnpm npm:publish:check       # preflight đầy đủ + kiểm tra tarball (không cần đăng nhập)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # xác nhận & publish gói gốc `zealakit`
pnpm npm:publish:all         # preflight & publish đủ 6 gói theo thứ tự
```

Ghi đè: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (hoặc biến môi trường `NPM_PUBLISH_*`). Không bao giờ commit token — đăng nhập qua `npm login`. Script từ chối worktree bẩn (trừ khi dùng `--allow-dirty`), runtime dep `workspace:*` và thiếu xác thực. Phiên bản đã có trên registry sẽ được bỏ qua để các gói còn lại tiếp tục phát hành.

Sau khi phát hành:

```bash
git tag v<version>
git push origin v<version>
```
