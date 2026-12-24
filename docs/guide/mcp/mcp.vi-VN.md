# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` chạy một máy chủ [Model Context Protocol](https://modelcontextprotocol.io) trên stdio để các coding agent có thể lập kế hoạch, khởi tạo, cập nhật và xác minh dự án bằng các lời gọi có cấu trúc, được xác thực thay vì đoán cờ CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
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
| `create` | có | Cần `confirm: true` và `planToken` từ `plan`; từ chối đích không rỗng |
| `plan_stack` | không | Chạy thử đa ứng dụng `monorepo` (Node workspace) hoặc `polyrepo` (các repo cùng cấp đa hệ sinh thái) |
| `create_stack` | có | Cần `confirm: true` và `planToken` từ `plan_stack`; tạo workspace `monorepo` hoặc các repo cùng cấp `polyrepo` bên trong `--root` |
| `add` | chỉ khi `dryRun: false` | Thêm recipe vào dự án (`dryRun: false` yêu cầu `planToken`); xung đột được báo cáo, không bao giờ ghi đè âm thầm |
| `check` | chỉ khi `fix: true` | Kiểm tra tuân thủ cấu trúc/manifest/skill (`schema/check.schema.json`) |
| `doctor` | không | Kiểm tra sức khỏe dự án (`zealakit.project.check()`); CLI `zealakit doctor` thêm kiểm tra toolchain |
| `outdated` | không | So sánh dải phụ thuộc của dự án với kit hiện tại |
| `list_tools`, `tool_guide` | không | Công cụ Lighthouse bên ngoài tùy chọn, chỉ đọc (bỏ qua tra cứu chủ động nếu đã có plugin/skill/CLI tương đương; `tool_guide` hỗ trợ `localDir?` và chạy cổng bảo mật tiền cài đặt ngoại tuyến kèm đánh dấu dữ liệu không tin cậy, không bao giờ tự cài đặt) |
| `upgrade_tools` | không | Kiểm tra bản phát hành upstream bằng bộ nhớ đệm TTL (`3`/`7`/`30` ngày); mặc định ngoại tuyến trong MCP trừ khi bật `--allow-network` |
| `list_skills` | không | Liệt kê progressive skills (`grill-me`, `design-patterns`, `system-design`, `analyze`, `plan`, `review`, `workflow`, `terse-chat`) và trạng thái cài đặt |
| `add_skill`, `upgrade_skills` | chỉ khi `dryRun: false` | Xem trước hoặc cài đặt/nâng cấp progressive skills do Zealakit quản lý (`dryRun: false` yêu cầu `planToken`) mà không chạm vào skill ngoài |
| `audit_skills` | không | Kiểm toán bảo mật tĩnh ngoại tuyến cho skill/tài liệu agent cục bộ của workspace hoặc thư mục skill độc lập bên trong `--root` |

Quy tắc: mọi đường dẫn đều tương đối với `--root` và được phân giải có theo symlink — bất kỳ đường dẫn nào thoát ra ngoài đều bị từ chối. Các công cụ ghi (`create`, `create_stack`, `add`, `check` khi `fix: true`, `add_skill`, `upgrade_skills`) yêu cầu `planToken` do máy chủ cấp từ bước chạy thử trước đó, và đầu ra từ workspace/bên ngoài luôn có đánh dấu dữ liệu không tin cậy. Truyền `--read-only` để tắt mọi công cụ ghi, `--allow-network` để cho phép truy vấn mạng trong `upgrade_tools`, và `--allow-destructive` để bật `overwriteFiles`/`force`. stdout chỉ mang thông điệp giao thức. Máy chủ được triển khai trực tiếp trên JSON-RPC/stdio (không phụ thuộc SDK) trên nền `zealakit/api`.
