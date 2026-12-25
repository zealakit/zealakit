# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Công cụ khởi tạo dự án đa ngôn ngữ gọn nhẹ và hàng rào kiến trúc cho AI agent và lập trình viên.**

Chọn một template, chỉ thêm những gì bạn cần, và nhận ngay một repository độc lập kèm dependencies, scripts và quy chuẩn rõ ràng — **31 templates**, **96 recipes**, **5 ecosystems** (`node`, `go`, `python`, `rust`, `game` — `templates/game/`: `godot`, `bloom`), không daemon chạy nền và không xung đột với công cụ AI sẵn có.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Lưu ý quan trọng** Zealakit là công cụ hỗ trợ khởi tạo và áp dụng quy chuẩn. Kết quả AI phụ thuộc vào mô hình và mức độ suy luận — luôn rà soát mã nguồn, kiến trúc và dependencies trước khi phát hành, và đảm bảo cấu trúc thư mục phù hợp với đội ngũ của bạn.

---

## Install

```bash
npm install --global zealakit
```

Hoặc chạy trực tiếp không cần cài global:

```bash
npx zealakit create
```

Yêu cầu **Node.js 22.12+**. Lõi `zealakit` gọn nhẹ; các satellite tùy chọn `@zealakit/zlk-pack-*` (`zlk-pack-coding`, `zlk-pack-uxui`, `zlk-pack-multimedia`, `zlk-pack-3d`) ở chế độ `opt-in` và không bao giờ tự cài đặt ngầm. Xem [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) cho toolchain tùy chọn của Go, Python, Rust, Godot 4 và Bloom.

---

## Quick start

### With your AI coding assistant

1. Cài global (`npm install --global zealakit`) hoặc kết nối MCP (`zealakit mcp --root .`).
2. Mô tả mục tiêu bằng ngôn ngữ tự nhiên:

> _"Dùng zealakit để tạo web app quản lý công việc cho phép thêm, sửa, lọc và lưu dữ liệu cục bộ."_

Xem prompt mẫu sao chép nhanh tại [Mẫu Prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md).

### With the CLI

```bash
zealakit create                                # hướng dẫn tương tác
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run          # xem trước thay đổi trước khi áp dụng
zealakit check                                 # kiểm tra cấu trúc, skill, i18n và .env
```

Tự khởi chạy ứng dụng bên trong `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Làm rõ (`grill-me`):** Khi yêu cầu thiếu thông tin, agent hỏi 3–4 câu trắc nghiệm ngắn (UI kit mặc định: **Zealakit Headless `@zealakit/*`**) thay vì tự đoán.
2. **Duyệt thiết kế (`system-design`):** Trước khi ghi file, agent trình bày bảng **Thiết kế hệ thống & Tech Stack** ngắn gọn và chờ duyệt một bước.
3. **Khởi tạo sạch sẽ:** Mỗi repo nằm trong thư mục `<project-name>/` riêng (`pnpm`, `.env` chạy ngay, `.env.example` chỉ gồm `KEY=`, i18n/layout sẵn, `.agents/skills/*`). Các repo không liên quan luôn tách biệt (`isolated`). Với `scope: game`, `raw-assets/` được tách riêng, chỉ dùng `Git LFS` cho tệp nhị phân, và theo chuẩn `BCP 47` chữ thường (`en-us`, `vi-vn`) với các namespace `common`, `action`, `field`, `message`, `status`, `dialogue`.
4. **Kiểm tra tĩnh:** Agent chạy `zealakit check`, kiểm tra tĩnh (`oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, `build`), rồi bàn giao câu lệnh khởi chạy cho bạn.

---

## Commands

Xem đầy đủ cờ và ví dụ tại [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) và [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md):

- **Khởi tạo:** `zealakit create [name]`, `zealakit add <recipes...>`, `zealakit recipe`
- **Kiểm tra & bảo trì:** `zealakit check`, `zealakit deps check|plan`, `zealakit outdated`, `zealakit doctor`
- **Phân tích & điều phối:** `zealakit analyze`, `zealakit plan`, `zealakit review`, `zealakit workflow`
- **Skills, tools & satellites:** `zealakit skill`, `zealakit tools`, `zealakit info`, `zealakit mcp`, `zealakit uxui`, `zealakit image|video|audio|3d`, `zealakit setup` (`/zlk-*` khi dùng qua plugin)

---

## Configuration

Dự án ghi nhận `kitVersion`, `template`, `recipes` và `createdAt` trong `zealakit.json` (liên kết tới schema cục bộ hoặc gắn theo `kitVersion`). Cấu hình CLI mặc định (`pm`, `git`, `install`) đọc từ `~/.config/zealakit/config.json`, `./zealakit.config.json` hoặc `--config <file>`. Xem [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md), [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) và [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md).

---

## Exit codes

`0` = thành công / hủy · `1` = lỗi nội bộ · `2` = sai cú pháp · `exit 3` = lỗi `fail-closed` (validation, security, `Git LFS`, schema hoặc `zealakit check`). Xem [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) và [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md).

---

## Limitations & sizing guidance

- **Không tự xây trọn vẹn ứng dụng chỉ qua một prompt:** Chất lượng đầu ra phụ thuộc vào ngữ cảnh nghiệp vụ bạn cung cấp và model/mức suy luận AI.
- **Nêu rõ nghiệp vụ & quy mô thực tế:** Mô tả luồng chính và tải dự kiến (prototype hay hệ thống nhiều người dùng) để tránh over-engineering hoặc under-sizing.

---

## FAQs

**Zealakit có tự cài dependencies hay tự chạy ứng dụng không?** Chế độ tương tác sẽ hỏi trước khi cài; `-y` và `--json` bỏ qua trừ khi truyền `--install`. Agent chỉ chạy kiểm tra tĩnh rồi bàn giao lệnh khởi chạy. Zealakit cũng không tự cài đặt ngầm satellite (`@zealakit/zlk-pack-*`) hay plugin.

**Zealakit có khóa chặt runtime hay ghi đè cấu hình editor không?** Không. Dự án sinh ra không phụ thuộc runtime vào Zealakit, và Zealakit không sửa `.claude/` hay `.cursor/rules/`.

**Có thể kết hợp nhiều linter, state hay UI kit không?** Danh mục loại trừ chỉ chọn một (`oxc`/`biome`/`eslint`, UI kit, state). Các recipe không loại trừ (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) kết hợp tự do.

**Zealakit có hỗ trợ `monorepo` và đa ngôn ngữ không?** Có — dùng `--stack web=next,api=hono` (mặc định `monorepo` dùng `pnpm` workspace, tùy chọn `--turbo`, hoặc `--mode polyrepo` cho các repo Node/Go/Python/Rust/Game tách riêng).

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) ([NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)); đóng góp yêu cầu ký [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) — dự án sinh ra không mang nghĩa vụ `NOTICE` của Apache-2.0.

Mã nguồn: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Báo lỗi](https://github.com/zealakit/zealakit/issues)
