# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Công cụ khởi tạo dự án đa ngôn ngữ gọn nhẹ và hàng rào kiến trúc cho AI agent và lập trình viên.**

Chọn một template, chỉ thêm những gì bạn cần, và nhận ngay một repository độc lập kèm dependencies, scripts và quy chuẩn rõ ràng — không daemon chạy nền, không file cấu hình workspace thừa, và không xung đột với công cụ AI sẵn có của bạn.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Lưu ý quan trọng** Zealakit là công cụ hỗ trợ khởi tạo và áp dụng quy chuẩn — chất lượng đầu ra do AI tạo ra vẫn phụ thuộc nhiều vào mô hình AI và mức độ suy luận được sử dụng. Việc kiểm tra và xác minh thủ công bởi con người vẫn là bắt buộc trước khi tin dùng hoặc triển khai mã nguồn, quyết định kiến trúc hay dependencies; các đội nhóm cũng nên đánh giá xem cấu trúc thư mục và quy ước của Zealakit có phù hợp với codebase và tiêu chuẩn kỹ thuật hiện có trước khi áp dụng.

---

## Install

```bash
npm install --global zealakit@beta
```

Hoặc chạy trực tiếp không cần cài global:

```bash
npx zealakit@beta create
```

Yêu cầu **Node.js 22.12+** (xem [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) cho Go, Python và Rust).

---

## Quick start

### With your AI coding assistant

1. Cài global (`npm install --global zealakit@beta`) hoặc kết nối MCP (`zealakit mcp --root .`).
2. Mô tả điều bạn muốn bằng ngôn ngữ tự nhiên:

> _"Dùng zealakit để tạo web app quản lý công việc cho phép thêm, sửa, lọc và lưu dữ liệu cục bộ."_

Xem [Mẫu Prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md) để lấy prompt mẫu cho SPA, full-stack, monorepo, desktop (Tauri v2), backend API, Python AI/dữ liệu và Rust CLI.

### With the CLI

```bash
zealakit create                              # hướng dẫn tương tác
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # xem trước thay đổi trước khi áp dụng
zealakit check                               # kiểm tra cấu trúc, skill, i18n và .env
```

Sau khi tạo xong, tự khởi chạy ứng dụng bên trong `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Làm rõ (`grill-me`):** Khi yêu cầu còn thiếu thông tin, agent hỏi 3–4 câu trắc nghiệm ngắn (gồm lựa chọn UI kit, mặc định **Zealakit Headless `@zealakit/*`**) thay vì tự đoán.
2. **Duyệt thiết kế (`system-design`):** Trước khi tạo file, agent hiển thị bảng tóm tắt **Thiết kế hệ thống & Tech Stack** ngắn gọn và chờ bạn duyệt một bước.
3. **Khởi tạo sạch sẽ:** Dự án mới luôn nằm trong thư mục `<project-name>/` riêng (với `pnpm`, `.env` chạy được ngay, `.env.example` chỉ gồm `KEY=`, i18n/layout sẵn sàng và `.agents/skills/*` theo từng workspace). Các repo không liên quan trong cùng phiên chat luôn tách biệt.
4. **Kiểm tra tĩnh:** Trước khi báo xong, agent chạy `zealakit check`, đối chiếu `.agents/skills/*` và chạy `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, `build` — còn việc khởi chạy ứng dụng để bạn tự thực hiện.

---

## Commands

Các lệnh CLI chính (xem đầy đủ cờ, stack, Lighthouse `skill`/`tools` và ví dụ tại [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) và [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md)):

- `zealakit create [name]` — tạo repo đơn hoặc `--stack` (`monorepo` / `polyrepo`), hỗ trợ `--dry-run` và `--json`
- `zealakit add <recipes...>` — gộp thêm recipe an toàn vào dự án hiện có
- `zealakit check` / `doctor` / `outdated` — kiểm tra cấu trúc, skill, `.env`, dependencies và toolchain
- `zealakit skill` / `tools` / `info` — quản lý progressive skills, công cụ Lighthouse và metadata registry

---

## Configuration

Mỗi dự án ghi nhận `kitVersion`, `template`, `recipes` và `createdAt` trong `zealakit.json` (với `$schema` trỏ tới `./node_modules/zealakit/schema/zealakit.schema.json` khi cài cục bộ, hoặc URL gắn theo `kitVersion`). Cấu hình mặc định (`pm`, `git`, `install`) đọc từ `~/.config/zealakit/config.json`, `./zealakit.config.json` hoặc `--config <file>` — xem [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) và [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) / [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md).

---

## Exit codes

`0` = thành công / huỷ prompt · `1` = lỗi nội bộ · `2` = sai cú pháp · `3` = lỗi kiểm tra cấu trúc hoặc `zealakit check`. Xem [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) và [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md).

---

## Limitations & sizing guidance

- **Không tự động xây trọn vẹn cả ứng dụng chỉ bằng một câu lệnh:** Zealakit cung cấp cấu trúc chuẩn, phần nối sẵn và hàng rào kiểm tra, nhưng chất lượng đầu ra phụ thuộc lớn vào ngữ cảnh nghiệp vụ bạn cung cấp — và phản hồi của AI có thể thay đổi hoặc lệch hướng tuỳ theo model và mức độ suy luận (thinking effort).
- **Mô tả rõ nghiệp vụ thực tế và quy mô dự kiến:** Hãy nêu rõ luồng nghiệp vụ chính cùng tải hiện tại và định hướng mở rộng tương lai (prototype/công cụ nội bộ hay hệ thống nhiều người dùng đồng thời cao). Ngữ cảnh rõ ràng giúp tránh cả **over-engineering** (tốn chi phí và độ phức tạp không cần thiết) lẫn **under-sizing** (làm quá sơ sài khiến khó mở rộng về sau).

---

## FAQs

**Zealakit có tự cài dependencies hay tự chạy ứng dụng không?** Ở chế độ tương tác, CLI sẽ hỏi trước khi cài; với `-y` hoặc `--json` sẽ bỏ qua trừ khi truyền `--install`. Agent chỉ chạy kiểm tra tĩnh/cấu trúc/build rồi gửi lại câu lệnh chạy (`pnpm dev`, v.v.) để bạn tự mở ứng dụng.

**Zealakit có khoá chặt runtime hay ghi đè cấu hình editor của tôi không?** Không. Dự án tạo ra hoàn toàn độc lập với Zealakit khi chạy, và Zealakit không bao giờ chiếm quyền hay sửa `.claude/`, `.cursor/rules/` của bạn.

**Có thể chọn cùng lúc nhiều linter, thư viện state hoặc UI kit không?** Các nhóm loại trừ nhau chỉ chọn một (`oxc`, `biome`, `eslint`; UI kit; state). Các recipe không loại trừ (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) kết hợp tự do.

**Zealakit có hỗ trợ monorepo và đa ngôn ngữ không?** Có — dùng `--stack web=next,api=hono` (`monorepo` mặc định dùng `pnpm` workspace, tuỳ chọn `--turbo`, hoặc `--mode polyrepo` cho các repo Node/Go/Python/Rust tách riêng).

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (xem [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — cho phép sử dụng thương mại/cộng đồng với điều khoản đóng góp Mục 5, cấp phép bằng sáng chế kèm chấm dứt khi kiện tụng, thông báo ghi công/chỉnh sửa và không cấp quyền nhãn hiệu (`zealakit skill install` / `add` sao chép hướng dẫn markdown Apache-2.0 vào `.agents/skills/`). Đóng góp yêu cầu ký [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) để dự án sinh ra không mang nghĩa vụ `NOTICE` của Apache-2.0.

Mã nguồn: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Báo lỗi](https://github.com/zealakit/zealakit/issues)
