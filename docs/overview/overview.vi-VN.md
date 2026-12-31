# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Khởi tạo dự án và kiểm tra cho AI coding agent.**

Zealakit đưa cho agent một template, các recipe đã chọn, và một bước tiếp theo ngắn. Agent xem trước một thay đổi, chờ bạn duyệt, ghi file, rồi kiểm kết quả. Bạn cũng có thể tự chạy cùng các lệnh đó.

Catalog có 31 template và 96 recipe trên `node`, `go`, `python`, `rust` và `godot`.

Bắt đầu từ [Bắt đầu với Zealakit](https://github.com/zealakit/zealakit/blob/main/docs/guide/start/start.vi-VN.md). Phần bàn giao cho agent nằm ở [Làm việc với AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.vi-VN.md). Contract nằm trong [spec kỹ thuật](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md).

## Install

Bạn cần Node.js 22.12 trở lên. Kiểm tra Node.js bằng `node --version`.

```bash
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` hỏi ngôn ngữ và hiện các pack đã cài. Chọn các pack cần giữ. Setup cài pack bạn thêm và gỡ pack bạn bỏ chọn. Bạn chọn được nhiều pack. Chạy lại `zealakit setup` để đổi pack đã cài.

Claude, Codex, DSH, Antigravity và Grok dùng plugin. Cài cho một host, hoặc cài mọi host đã phát hiện:

```bash
zealakit plugin install claude
zealakit plugin install
```

Với agent không nằm trong danh sách đó, cài skill trong thư mục dự án:

```bash
zealakit skill install
```

## Quick start

Mở thư mục dự án trong agent.

Dán prompt này:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Thêm prompt nằm ở [Mẫu prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md).

Khi agent hiện plan, hãy duyệt hoặc yêu cầu sửa. Khi agent đưa lệnh khởi chạy, hãy chạy lệnh đó. Với ví dụ này:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` in ra một URL local. Mở URL đó trên trình duyệt.

## Use as AI plugin

Sau `zealakit plugin install`, Claude, Codex, DSH, Antigravity và Grok chạy được các lệnh `/zlk-*`. Viết yêu cầu trên cùng một dòng. Bạn có thể bắt đầu bằng:

```text
/zlk-analyze Write the product facts for a todo app
```

| Lệnh | Agent làm gì |
| --- | --- |
| `/zlk-analyze` | Ghi phân tích và yêu cầu sản phẩm vào `docs/product/` |
| `/zlk-plan` | Ghi plan theo giai đoạn và dừng để bạn duyệt |
| `/zlk-uxui` | Ghi spec UX/UI dạng chữ. Cần `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Xem trước thay đổi code, chờ duyệt, rồi ghi và kiểm. Agent hỏi trước khi dùng `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Chuẩn bị spec ảnh và kế hoạch asset. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Chuẩn bị storyboard video. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Chuẩn bị cue sheet audio. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Tạo model 3D từ phân tích và plan đã duyệt. Dùng plugin, skill hoặc tool 3D đã có. Chỉ gợi ý Sculta khi chưa có công cụ nào |
| `/zlk-review` | Ghi báo cáo review |
| `/zlk-workflow` | Chạy các stage đã chọn từ một lần phân tích dùng chung |

> Ghi chú cho Claude và Codex: Claude dùng `/zealakit:analyze` và vẫn giữ tên cũ `/zealakit:zlk-analyze`. Codex dùng `$zlk-analyze` và `$analyze`. Nếu Codex dùng tên plugin, hãy gõ `$zealakit:zlk-analyze` hoặc `$zealakit:analyze`. Nếu thiếu lệnh, mở session agent mới.

## With the CLI

Chạy các lệnh này từ một thư mục trống.

```bash
zealakit create my-app -t vite-react --dry-run
```

Một lần preview thành công kết thúc bằng `No files were written.` Tạo dự án, rồi kiểm tra:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
cd my-app
pnpm install
zealakit check
```

## Agent support

| Bề mặt | Agent nhận được gì |
| --- | --- |
| Plugin theo host | Claude, DSH, Antigravity và Grok nạp lệnh `/zlk-*`. Codex nạp cùng các stage đó dưới dạng skill. DSH còn nạp MCP client. |
| Skill | `.agents/skills/zealakit/` bảo agent preview, chờ duyệt, và check. |
| MCP | `mcp --root .` mở 17 tool trong thư mục đó. |
| CLI | Cùng các lệnh, kèm JSON output cho bước tiếp theo. |

Plugin gọi CLI local. Plugin không đóng gói template, recipe hay binary Zealakit. Bạn vẫn duyệt plan, screenshot và video.

## Commands

| Lệnh                 | Việc lệnh làm                                |
| -------------------- | -------------------------------------------- |
| `create`             | Xem trước hoặc ghi một dự án từ template     |
| `add`                | Xem trước hoặc áp dụng recipe                |
| `recipe resolve`     | Tìm recipe tương thích cho một intent        |
| `check`              | Kiểm cấu trúc dự án, skill và quy tắc env    |
| `setup`              | Hiện pack đã cài, rồi thêm hoặc bớt pack     |
| `plugin install`     | Cài plugin theo host                         |
| `skill install`      | Ghi router skill vào dự án                   |
| `mcp`                | Chạy MCP server giới hạn trong root          |
| `review`             | Kiểm và ghi deliverable của feature          |
| `workflow --summary` | In trạng thái feature và hành động tiếp theo |

Cờ đầy đủ nằm ở [CLI reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md). Template và recipe nằm ở [Templates and recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md).

## Configuration

Dự án đã tạo ghi `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` và `createdAt` trong `zealakit.json`. `--no-manifest` bỏ file đó. Mặc định CLI đọc từ `config.json` của user, `./zealakit.config.json`, hoặc `--config <file>`. File user nằm trong `$ZEALAKIT_CONFIG_DIR`, nếu không thì `$XDG_CONFIG_HOME/zealakit`, nếu không thì `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Mã  | Ý nghĩa                                              |
| --- | ---------------------------------------------------- |
| `0` | Thành công, hoặc lời nhắc tương tác đã bị hủy        |
| `1` | Lỗi nội bộ không mong muốn                           |
| `2` | Sai cú pháp                                          |
| `3` | Lỗi kiểm tra hợp lệ, tương thích, bảo mật hoặc check |

## License

CLI, schema và skill đi kèm dùng [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Template và recipe dùng [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). Xem [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
