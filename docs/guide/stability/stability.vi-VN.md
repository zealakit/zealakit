# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit vẫn đang ở giai đoạn beta: chưa có gì là cuối cùng, và chưa có bản phát hành ổn định nào được lên kế hoạch trong chu kỳ này. Trang này liệt kê những gì một bản phát hành ổn định trong tương lai dự định giữ lại, cùng các bài kiểm thử cố định từng mục **hôm nay**. Cho đến lúc đó hợp đồng có thể thay đổi — nhưng chỉ một cách có chủ đích: bất kỳ thay đổi nào làm hỏng kiểm thử hợp đồng đều cần một mục **Breaking** trong `CHANGELOG.md` ngay trong cùng pull request.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| Các lệnh và cờ CLI (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` so sánh từng `--help` với `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` và xem lại diff |
| Mã thoát `0` ok · `1` nội bộ · `2` cú pháp · `3` lỗi xác thực/kiểm tra | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixture `tests/fixtures/projects/*-beta4` và `*-beta6` | Trường mới mang tính bổ sung; cấu trúc khác cần `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Trường bổ sung được chấp nhận; xóa/đổi tên trường bắt buộc là breaking |
| Programmatic API: `@zealakit/core` và `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` khóa các export runtime | `./internal` **không** có cam kết ổn định |
| `zealakit.json` cho stack, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`); `recipe.json` (`schema/recipe.schema.json`); `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Manifest dự án v1 vẫn đọc được; v2 chỉ xuất hiện ở gốc stack |
| Tên công cụ MCP và bắt tay giao thức (`zealakit mcp` — 10 công cụ gồm `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Công cụ mới mang tính bổ sung; đổi tên/xóa một công cụ là breaking |
| Kiểu và runtime của `zealakit/api` trong tarball đã đóng gói | `pnpm test:pack` (chạy và kiểm tra kiểu) | — |
| Ecosystem id (`node`, `go`, `python`) trong `zealakit.json`, `info --ecosystem`, và các schema | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | Ecosystem mới mang tính bổ sung |
| Lộ trình nâng cấp: dự án tạo bởi bản beta trước vẫn hoạt động với `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | Chỉ tạo lại fixture để thêm beta mới, không bao giờ để che giấu lỗi gãy |

Các schema xác thực _vỏ bọc_ của mỗi đầu ra (khóa bắt buộc, enum, kiểu dữ liệu). Các trường bên trong payload siêu dữ liệu `info` có thể mở rộng thêm.

## Rules

1. **Bổ sung là tự do.** Lệnh, cờ, trường JSON tùy chọn, recipe và template mới không cần thay đổi hợp đồng.
2. **Thay đổi phá vỡ cần ghi chú.** Xóa hoặc đổi tên lệnh, cờ, trường JSON bắt buộc, mã thoát hoặc trường `zealakit.json` đòi hỏi một mục "Breaking" trong `CHANGELOG.md` và cập nhật snapshot/schema trong cùng thay đổi.
3. **Đánh dấu lỗi thời trước khi xóa.** Một lệnh hoặc cờ bị đánh dấu lỗi thời sẽ in cảnh báo và được ghi nhận là deprecated trong ít nhất một bản beta trước khi bị xóa.
4. **Dự án được tạo ra không nằm trong phạm vi cam kết.** _Nội dung_ template và recipe thay đổi giữa các bản phát hành; hãy dùng `zealakit outdated` / `zealakit add` để xem và áp dụng khác biệt.

## Removed

- **Hệ thống con Project Discovery (`1.0.0-beta.6`):** đã xóa `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, các trường `INFO_SCHEMA_VERSION` 4 (`projectTypes`, `capabilities`, `discovery`), và `ZealakitApiError`.
- `zealakit [name] -t … -w …` (dạng scaffold ở root) — đã xóa; thoát với mã `2` kèm chỉ dẫn tới `zealakit create`. `zealakit --info` vẫn là bí danh của `zealakit info`.

## Currently deprecated

Không có.

## Experimental

Hiện tại chưa có tính năng nào được đánh dấu thử nghiệm.
