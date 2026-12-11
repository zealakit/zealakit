# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` chạy một máy chủ [Model Context Protocol](https://modelcontextprotocol.io) trên stdio để các coding agent có thể lập kế hoạch, khởi tạo, cập nhật và xác minh dự án bằng các lời gọi có cấu trúc, được xác thực thay vì đoán cờ CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
```

Đăng ký máy chủ, ví dụ trong Claude Code (`.mcp.json`) hoặc Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | không | Siêu dữ liệu với cùng bộ lọc như `zealakit info` |
| `plan` | không | Tệp, gói, kiểm tra, yếu tố chặn cho một dự án mới |
| `create` | có | Cần `confirm: true`; từ chối đích không rỗng |
| `plan_stack` | không | Chạy thử đa ứng dụng `monorepo` (Node workspace) hoặc `polyrepo` (các repo cùng cấp đa hệ sinh thái) |
| `create_stack` | có | Cần `confirm: true`; tạo workspace `monorepo` hoặc các repo cùng cấp `polyrepo` bên trong `--root` |
| `add` | chỉ khi `dryRun: false` | Thêm recipe vào dự án; xung đột được báo cáo, không bao giờ ghi đè âm thầm |
| `check` | chỉ khi `fix: true` | Kiểm tra tuân thủ cấu trúc/manifest/skill (`schema/check.schema.json`) |
| `doctor` | không | Kiểm tra sức khỏe dự án (`zealakit.project.check()`); CLI `zealakit doctor` thêm kiểm tra toolchain |
| `outdated` | không | So sánh dải phụ thuộc của dự án với kit hiện tại |
| `list_tools`, `tool_guide` | không | Duyệt các công cụ Lighthouse bên ngoài được tuyển chọn và hướng dẫn thiết lập/quy trình |
| `upgrade_tools` | không | Kiểm tra bản phát hành upstream bằng bộ nhớ đệm TTL (`3`/`7`/`30` ngày) có dự phòng ngoại tuyến |
| `list_skills` | không | Liệt kê progressive skills (`design-patterns`, `system-design`) và trạng thái cài đặt |
| `add_skill`, `upgrade_skills` | chỉ khi `dryRun: false` | Xem trước hoặc cài đặt/nâng cấp progressive skills do Zealakit quản lý mà không chạm vào skill ngoài |

Quy tắc: mọi đường dẫn đều tương đối với `--root` và được phân giải có theo symlink — bất kỳ đường dẫn nào thoát ra ngoài đều bị từ chối. stdout chỉ mang thông điệp giao thức. Máy chủ được triển khai trực tiếp trên JSON-RPC/stdio (không phụ thuộc SDK) trên nền `zealakit/api`.
