# Bắt đầu với Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [Hướng dẫn](../README.md)

Zealakit giúp coding agent giữ một bố cục dự án có thể lặp lại: template, recipe đã chọn, và các bước kiểm tra. Công cụ không chọn sản phẩm, không duyệt file sáng tạo, và không xuất bản release.

Checkout này là `1.0.0-beta.13` và chưa được publish. Gói npm công khai là `1.0.0-beta.12`. `npm install --global zealakit` và `npx zealakit` cài bản đã publish đó. Các lệnh trên trang này đã được đối chiếu với bản build local `1.0.0-beta.13`. Đừng giả định `latest` đã gồm các lệnh đó.

## Quyết định có dùng hay không

Dùng Zealakit khi bạn muốn cùng một scaffold, cùng bộ recipe, và cùng bước kiểm tra offline qua nhiều lần chạy agent. Không dùng khi bạn chỉ sửa một lần trong repository sẵn có và không muốn Zealakit mô tả repository đó.

| Thành phần | Việc nó làm | Cách có được |
| --- | --- | --- |
| CLI `zealakit` | Xem trước và tạo dự án, thêm recipe, kiểm tra cấu trúc, review artifact | Build checkout này, hoặc cài bản npm đã publish |
| MCP | Cho editor gọi cùng công cụ lập kế hoạch và kiểm tra qua stdio | `zealakit mcp --root .` sau khi đã có CLI |
| Skills | Hướng dẫn ngắn để agent scaffold và review | Nằm trong `skills/`; cài bằng `zealakit skill install` |
| Plugin host | Cho Claude, Codex, DSH, Antigravity hoặc Grok nạp skill và MCP server của Zealakit | `zealakit plugin install` hoặc `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Hợp đồng chung cho path, artifact và satellite | Package trong checkout này; chưa publish lên npm |
| Coding pack | Template và recipe | `@zealakit/zlk-pack-coding`, cài bằng `zealakit setup`, chưa publish |
| UX/UI pack | Spec dạng chữ và audit | `@zealakit/zlk-pack-uxui`, cài bằng `zealakit setup`, chưa publish |
| Multimedia pack | Spec ảnh, video và audio | `@zealakit/zlk-pack-multimedia`, cài bằng `zealakit setup`, chưa publish |
| 3D pack | Audit scene và budget | `@zealakit/zlk-pack-3d`, cài bằng `zealakit setup`, chưa publish |

`npm install --global zealakit` cài CLI. Chạy `zealakit setup` để chọn ngôn ngữ, xem pack đã cài, rồi giữ, thêm hoặc bớt pack. CLI vẫn xem trước và scaffold khi thiếu pack. Lệnh của pack dừng lại khi pack đó chưa được cài. Node.js, pnpm và toolchain của từng hệ sinh thái vẫn là công cụ bên ngoài.

Người dùng vẫn quyết định lời hứa sản phẩm, duyệt ảnh chụp hoặc video, và ủy quyền publish.

## Lấy kết quả hữu ích đầu tiên

Bắt đầu trong một thư mục làm việc trống, không đứng trong checkout Zealakit. Các lệnh dưới đây chỉ dùng checkout làm nơi chứa CLI. Thay `/path/to/zealakit` bằng đường dẫn checkout đó.

Điều kiện: Node.js 22.12 trở lên, và CLI đã build:

```bash
cd /path/to/zealakit
pnpm install
pnpm build
node dist/index.js --version
```

`--version` trên checkout này in `1.0.0-beta.13`.

Tạo thư mục xem trước dùng một lần và resolve dự án mà không ghi file:

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
node /path/to/zealakit/dist/index.js create contact-preview -t vite-react --dry-run
```

Kết quả đã kiểm tra: exit `0`, bản xem trước có tiêu đề `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` được đánh dấu auto, và dòng `No files were written.` Thư mục xem trước vẫn trống.

`create` không có tùy chọn `--cwd`. Hãy chạy lệnh từ thư mục làm việc sẽ nhận dự án.

Chỉ áp dụng cùng kế hoạch đó khi bạn muốn file xuất hiện trên đĩa:

```bash
node /path/to/zealakit/dist/index.js create contact-preview -t vite-react -y --no-install --no-git
```

Lệnh này ghi `~/zealakit-preview/contact-preview/`, gồm `zealakit.json`, mã nguồn và file skill cho agent. Nó không cài package và không tạo git commit khi bạn truyền `--no-install` và `--no-git`. Kiểm tra thành công bằng:

```bash
node /path/to/zealakit/dist/index.js check ~/zealakit-preview/contact-preview
```

Cách xử lý:

| Bạn thấy gì | Việc cần làm |
| --- | --- |
| `unknown option '--cwd'` khi chạy `create` | `cd` vào thư mục làm việc rồi chạy lại `create` |
| Bản xem trước báo đích không trống | Chọn tên dự án khác, hoặc chỉ dùng `--force` sau khi đã xem thư mục |
| Không có `node dist/index.js` | Chạy `pnpm build` trong checkout Zealakit |
| `zealakit` đã publish từ chối `recipe resolve` | Bạn đang ở `1.0.0-beta.12`. Dùng `dist/index.js` của checkout này cho lệnh beta.13 |

Tiếp theo: [đi hết một feature](../feature/feature.vi-VN.md).
