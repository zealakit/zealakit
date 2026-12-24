# MCP Server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` chạy máy chủ [Model Context Protocol](https://modelcontextprotocol.io) giới hạn trong `--root` qua stdio JSON-RPC (không phụ thuộc SDK, xây trên `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # giới hạn trong workspace
zealakit mcp --root ./workspace --read-only                      # tắt mọi công cụ ghi
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Đăng ký trong `.mcp.json` (Claude Code) hoặc `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Công cụ (17)

| Công cụ | Ghi file? | Mục đích |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | không | Metadata với cùng bộ lọc như `zealakit info` |
| `plan` | không | Xem trước tệp, gói, lỗi chặn và cấp `planToken` |
| `create` | có | Tạo dự án (cần `confirm: true` + `planToken`; từ chối đích không rỗng) |
| `plan_stack` | không | Xem trước stack `monorepo`/`polyrepo` và cấp `planToken` |
| `create_stack` | có | Tạo stack trong `--root` (cần `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | Xem trước hoặc thêm recipe (cần `planToken` khi áp dụng; giữ file đã sửa) |
| `check` | `fix: true` | Kiểm tra tuân thủ cấu trúc/manifest/skill ngoại tuyến (`schema/check.schema.json`) |
| `doctor` | không | Kiểm tra sức khỏe dự án (CLI `doctor` thêm kiểm tra toolchain) |
| `outdated` | không | So sánh dải dependency với kit hiện tại |
| `list_tools`, `tool_guide` | không | Công cụ ngoài Lighthouse chỉ đọc (`tool_guide` chạy cổng bảo mật tiền cài đặt offline) |
| `upgrade_tools` | không | Kiểm tra bản phát hành qua TTL cache (`3`/`7`/`30` ngày); offline nếu thiếu `--allow-network` |
| `list_skills` | không | Liệt kê 8 progressive skills và trạng thái cài đặt |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Xem trước hoặc cài/nâng cấp progressive skills (cần `planToken` khi ghi) |
| `audit_skills` | không | Kiểm toán bảo mật tĩnh ngoại tuyến cho skill và tài liệu agent |

## Quy tắc bảo mật

- Mọi đường dẫn được phân giải tương đối với `--root` theo symlink; vượt biên bị từ chối.
- Mọi thao tác ghi (`create`, `create_stack`, `add`, `check` với `fix: true`, `add_skill`, `upgrade_skills`) bắt buộc có `planToken` do máy chủ cấp từ bước chạy thử.
- Phản hồi chứa nội dung workspace/bên ngoài kèm `untrustedDataNotice` ở cấp cao nhất.
- `--allow-destructive` mở `overwriteFiles` / `force`; stdout chỉ truyền thông điệp giao thức.
