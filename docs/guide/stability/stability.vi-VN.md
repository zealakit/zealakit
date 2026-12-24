# Stability Contract (Draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit đang ở giai đoạn beta (`v1.0.0-beta.13`). Trang này liệt kê hợp đồng hướng tới bản ổn định `1.0.0` và các kiểm thử đang khóa từng mục. Mọi thay đổi phá vỡ đều phải có mục **Breaking** trong `CHANGELOG.md` ngay trong cùng PR.

## Các hợp đồng được bảo vệ

| Hợp đồng | Khóa bởi | Cách cập nhật |
| --- | --- | --- |
| Lệnh & cờ CLI (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Mã thoát (`0` ok · `1` nội bộ · `2` cú pháp · `3` lỗi kiểm tra/bảo mật/`check`) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixture `*-beta4` / `*-beta6` | Bổ sung trường được phép; đổi cấu trúc cần `schemaVersion: 2` |
| Định dạng JSON (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Bổ sung trường được phép; xóa/đổi tên trường bắt buộc là breaking |
| Manifest stack (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Manifest v1 vẫn đọc được |
| Programmatic API (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` **không** có cam kết ổn định |
| MCP server (`zealakit mcp` — 17 công cụ) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Công cụ mới mang tính bổ sung; xóa/đổi tên là breaking |
| Ecosystem id (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | Ecosystem mới mang tính bổ sung |
| Tương thích dự án beta cũ (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Không tạo lại fixture để che giấu lỗi gãy |

Schema xác thực _vỏ bọc_ đầu ra (khóa bắt buộc, enum, kiểu dữ liệu); payload metadata `info` có thể mở rộng thêm.

## Quy tắc

1. **Bổ sung là tự do:** Lệnh, cờ, trường JSON tùy chọn, recipe và template mới không cần nâng hợp đồng.
2. **Thay đổi phá vỡ cần ghi chú:** Xóa/đổi tên lệnh, cờ, trường bắt buộc, mã thoát hoặc trường manifest đòi hỏi mục **Breaking** trong `CHANGELOG.md` và cập nhật snapshot/schema.
3. **Đánh dấu deprecated trước khi xóa:** In cảnh báo và ghi nhận ít nhất một bản prerelease trước khi gỡ.
4. **Nội dung dự án sinh ra không khóa cứng:** Nội dung template/recipe tiến hóa giữa các bản; dùng `zealakit outdated` / `zealakit add` để đối chiếu.

## Đã gỡ / Lỗi thời / Thử nghiệm

- **Đã gỡ (`1.0.0-beta.6`):** Hệ thống Project Discovery (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, các trường `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) và cú pháp gốc `zealakit [name] -t ... -w ...` (thoát `2`, chỉ dẫn tới `zealakit create`). `zealakit --info` vẫn là bí danh của `zealakit info`.
- **Đã gỡ (chuyển hướng Product Factory):** Bí danh `brainstorm` / `analytic` (thoát `2`, chỉ dẫn tới `zealakit analyze --focus brd|prd`).
- **Hiện lỗi thời (deprecated):** Không có.
- **Thử nghiệm (experimental):** Không có (`gpui-app` tùy chọn bám GPUI trước 1.0; `bloom` bám `~0.4.16`).
