# Đóng góp cho Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Xử lý sự cố](../troubleshoot/troubleshoot.vi-VN.md)

Trang này thay cho file gốc `README_DEV.md`. Tài liệu người dùng bắt đầu từ [README](https://github.com/zealakit/zealakit/blob/main/README.md) và [hướng dẫn](../README.md).

## Bố cục repository

Monorepo pnpm này chuẩn bị 6 đích publish: `zealakit` ở root cùng `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` và `@zealakit/zlk-pack-3d`. `internal/*` và `packages/cli` vẫn private.

| Khu vực | Đường dẫn |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Pack | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Core và API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Template và recipe | `templates/`, `recipes/` |
| Schema | `schema/` |
| Tài liệu người dùng | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Nơi sở hữu metadata

| Dữ liệu                                  | Nơi sở hữu                           |
| ---------------------------------------- | ------------------------------------ |
| Scope, category, UI framework, ecosystem | `internal/core/src/constants/`       |
| Registry template và recipe              | `packages/pack-coding/ecosystems/`   |
| Truy vấn `info --json`                   | `internal/core/src/info/`            |
| Kiểm tra tuân thủ                        | `internal/core/src/project/check.ts` |
| Cờ CLI và metadata package               | `packages/cli/src/`                  |

`zealakit info --json` đọc registry đang chạy. Filter không hợp lệ thoát `2`. Checkout này báo schema version `5`, 31 template và 96 recipe.

## Tài liệu và đóng gói

Trang tổng quan công khai nằm trong `docs/overview/`. `pnpm docs:check` kiểm tra unit tổng quan đó và các bản dịch. Tarball gốc ship `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` và `skills/`. Nó không ship ghi chú maintainer.

Skill dùng chung nằm trong `recipes/_shared/`. Chạy `pnpm sync:skills` sau khi sửa. `pnpm check:skills` kiểm tra tính khớp.

Yêu cầu beta.13 nằm trong [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md). Contract nằm trong [spec kỹ thuật](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md).

## Editor và kiểm tra

Dùng Oxlint và Oxfmt. Kiểm tra có kiểu chạy qua `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

Các bước release nằm trong [hướng dẫn release](../release/release.vi-VN.md). Publish cần một ủy quyền riêng. Trang này không ủy quyền việc đó.
