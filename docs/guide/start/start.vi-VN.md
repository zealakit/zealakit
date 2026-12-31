# Bắt đầu với Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [Hướng dẫn](../README.md)

Zealakit tạo một dự án từ template và bộ recipe. Hãy cài công cụ trước. Sau đó dùng với AI coding agent, hoặc tự chạy cùng các lệnh đó.

Checkout này mô tả `1.0.0-beta.13`. Gói npm công khai `zealakit` vẫn là `1.0.0-beta.12`. Sau khi cài, `zealakit --version` cho biết bạn đang có bản nào. Các lệnh trên trang này cần `1.0.0-beta.13`.

## Quyết định có dùng hay không

Dùng Zealakit khi bạn muốn cùng một scaffold, cùng bộ recipe, và cùng bước kiểm tra offline qua nhiều lần chạy agent. Một lần sửa trong repository sẵn có có thể đứng ngoài Zealakit khi bạn muốn repository đó không bị kit mô tả.

| Thành phần | Việc nó làm | Cách có được |
| --- | --- | --- |
| CLI `zealakit` | Xem trước và tạo dự án, thêm recipe, kiểm tra cấu trúc, review artifact | `npm install --global zealakit` |
| MCP | Cho editor gọi cùng công cụ lập kế hoạch và kiểm tra qua stdio | `zealakit mcp --root .` sau khi đã có CLI |
| Skills | Hướng dẫn ngắn để agent scaffold và review | Nằm trong `skills/`; cài bằng `zealakit skill install` |
| Plugin host | Cho Claude, Codex, DSH, Antigravity hoặc Grok nạp lệnh và MCP server của Zealakit | `zealakit plugin install` hoặc `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Hợp đồng chung cho path, artifact và satellite | Package trong checkout này; chưa publish lên npm |
| Coding pack | Template và recipe | `@zealakit/zlk-pack-coding`, cài bằng `zealakit setup`, chưa publish |
| UX/UI pack | Spec dạng chữ và audit | `@zealakit/zlk-pack-uxui`, cài bằng `zealakit setup`, chưa publish |
| Multimedia pack | Spec ảnh, video và audio | `@zealakit/zlk-pack-multimedia`, cài bằng `zealakit setup`, chưa publish |
| 3D pack | Spec scene, file dựng model và audit budget | `@zealakit/zlk-pack-3d`, cài bằng `zealakit setup`, chưa publish |

`npm install --global zealakit` cài CLI. Chạy `zealakit setup` để chọn ngôn ngữ, xem pack đã cài, rồi giữ, thêm hoặc bớt pack. CLI vẫn xem trước và scaffold khi thiếu pack. Lệnh của pack dừng lại khi pack đó chưa được cài. Node.js, pnpm và toolchain của từng hệ sinh thái vẫn là công cụ bên ngoài.

Người dùng vẫn quyết định lời hứa sản phẩm, duyệt ảnh chụp hoặc video, và ủy quyền publish.

## Cài đặt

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

## Lấy kết quả hữu ích đầu tiên

### Với AI agent

Mở thư mục cho dự án mới trong AI coding agent.

Dán prompt này:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Khi agent hiện plan, hãy duyệt hoặc yêu cầu sửa. Khi agent đưa lệnh khởi chạy, hãy chạy lệnh đó. Với ví dụ này:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` in ra một URL local. Mở URL đó trên trình duyệt.

Sau `zealakit plugin install`, host chạy được lệnh stage. Viết yêu cầu trên cùng một dòng:

```text
/zlk-analyze Write the product facts for a todo app
```

Danh sách lệnh và tên dùng trên Claude và Codex nằm ở [Làm việc với AI agent](../agents/agents.vi-VN.md).

### Với CLI

Bắt đầu trong một thư mục làm việc trống.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Kết quả đã kiểm tra: exit `0`, bản xem trước có tiêu đề `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` được đánh dấu auto, và dòng `No files were written.` Thư mục xem trước vẫn trống.

`create` không có tùy chọn `--cwd`. Hãy chạy lệnh từ thư mục làm việc sẽ nhận dự án.

Chỉ áp dụng cùng kế hoạch đó khi bạn muốn file xuất hiện trên đĩa:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

Lệnh này ghi `~/zealakit-preview/contact-preview/`, gồm `zealakit.json`, mã nguồn và file skill cho agent. Nó bỏ qua bước cài package và git commit đầu tiên khi bạn truyền `--no-install` và `--no-git`. Kiểm tra thành công bằng:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Cách xử lý:

| Bạn thấy gì | Việc cần làm |
| --- | --- |
| `unknown option '--cwd'` khi chạy `create` | `cd` vào thư mục làm việc rồi chạy lại `create` |
| Bản xem trước báo đích không trống | Chọn tên dự án khác, hoặc chỉ dùng `--force` sau khi đã xem thư mục |
| Không tìm thấy lệnh `zealakit` | Chạy `npm install --global zealakit`, rồi mở terminal mới |
| `zealakit --version` in `1.0.0-beta.12` | npm công khai vẫn cài bản đó. Chọn pack bằng `setup`, `plugin install` và `recipe resolve` cần `1.0.0-beta.13` |

Tiếp theo: [đi hết một feature](../feature/feature.vi-VN.md).
