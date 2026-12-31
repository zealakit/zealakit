# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Khởi tạo dự án và kiểm tra cho AI coding agent.**

Zealakit đưa cho agent một template, các recipe đã chọn, và một bước tiếp theo ngắn. Agent xem trước một thay đổi, chờ bạn duyệt, ghi file, rồi kiểm kết quả. Bạn cũng có thể tự chạy cùng các lệnh đó.

Dùng Zealakit khi bạn muốn agent tạo dự án theo cùng một cấu trúc, dùng lại bộ recipe và kiểm tra ngoại tuyến. Nếu chỉ sửa một lỗi nhỏ trong dự án có sẵn, bạn có thể bỏ qua bước thiết lập Zealakit.

Catalog có 31 template và 96 recipe trên `node`, `go`, `python`, `rust` và `godot`.

`zealakit --version` → `1.0.0-beta.13`

[Tất cả hướng dẫn](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [Làm việc với AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.vi-VN.md) · [spec kỹ thuật](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md)

## Install

Bạn cần Node.js 22.12 trở lên. Kiểm tra Node.js bằng `node --version`. Các ví dụ cần [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

Chọn ngôn ngữ trong `zealakit setup`, rồi đánh dấu tất cả các pack bạn muốn dùng. Zealakit cài các pack mới và gỡ các pack bạn bỏ chọn. Bạn có thể chạy lại lệnh này để thay đổi lựa chọn.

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

Trong AI coding agent, mở thư mục cha nơi bạn muốn tạo `my-app/`.

Dán prompt này:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Xem thêm ví dụ ở [Mẫu prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md).

Xem kế hoạch và yêu cầu chỉnh sửa nếu cần. Sau khi bạn duyệt và agent tạo xong dự án, chạy các lệnh sau trong thư mục cha.

```bash
cd my-app
pnpm install
pnpm dev
```

Mở địa chỉ mà `pnpm dev` hiển thị trong terminal bằng trình duyệt.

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

Bắt đầu trong một thư mục làm việc trống.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

Kết quả đã kiểm tra: exit `0`, bản xem trước có tiêu đề `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` được đánh dấu auto, và dòng `No files were written.` Thư mục xem trước vẫn trống.

`create` không có tùy chọn `--cwd`. Hãy chạy lệnh từ thư mục làm việc sẽ nhận dự án.

Sau khi kiểm tra bản xem trước, chạy lệnh sau để tạo dự án.

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

Lệnh này tạo thư mục `my-app/` chứa `zealakit.json`, mã nguồn và các skill cho agent. Hai cờ `--no-install` và `--no-git` bỏ qua bước cài dependency và khởi tạo Git. Tiếp theo, cài dependency, kiểm tra cấu trúc dự án rồi chạy ứng dụng.

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

Cách xử lý:

| Bạn thấy gì | Việc cần làm |
| --- | --- |
| `unknown option '--cwd'` khi chạy `create` | `cd` vào thư mục làm việc rồi chạy lại `create` |
| Bản xem trước báo đích không trống | Chọn tên dự án khác, hoặc chỉ dùng `--force` sau khi đã xem thư mục |
| Không tìm thấy lệnh `zealakit` | Chạy `npm install --global zealakit`, rồi mở terminal mới |

Tiếp theo: [triển khai một tính năng](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.vi-VN.md).

## Agent support

| Cách tích hợp | Agent nhận được gì |
| --- | --- |
| Plugin theo host | Claude, DSH, Antigravity và Grok nạp lệnh `/zlk-*`. Codex nạp cùng các stage đó dưới dạng skill. DSH còn nạp MCP client. |
| Skill | `.agents/skills/zealakit/` bảo agent preview, chờ duyệt, và check. |
| MCP | `mcp --root .` mở 17 tool trong thư mục đó. |
| CLI | Cùng các lệnh, kèm JSON output cho bước tiếp theo. |

Plugin gọi CLI local. Plugin không đóng gói template, recipe hay binary Zealakit. Bạn vẫn duyệt plan, screenshot và video.

### SDK & Packs

| Thành phần | Việc nó làm | Cách có được |
| --- | --- | --- |
| SDK `@zealakit/zlk-sdk` | Hợp đồng chung cho path, artifact và satellite | `pnpm add @zealakit/zlk-sdk` |
| Coding pack | Template và recipe | `zealakit setup` → `coding` |
| UX/UI pack | Spec dạng chữ và audit | `zealakit setup` → `uxui` |
| Multimedia pack | Spec ảnh, video và audio | `zealakit setup` → `multimedia` |
| 3D pack | Spec scene, file dựng model và audit budget | `zealakit setup` → `3d` |

CLI vẫn xem trước và scaffold khi thiếu pack. Lệnh của pack dừng lại khi pack đó chưa được cài. Node.js, pnpm và toolchain của từng hệ sinh thái vẫn là công cụ bên ngoài.

### MCP

```json
{
  "mcpServers": {
    "zealakit": {
      "command": "zealakit",
      "args": ["mcp", "--root", "."]
    }
  }
}
```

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
