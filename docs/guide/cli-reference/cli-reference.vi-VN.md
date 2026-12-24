# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Tài liệu tham chiếu đầy đủ về lệnh, quy tắc cấu hình và mã thoát cho `zealakit`.

## Requirements

- **Node.js 22.12+** cho CLI (template `nuxt` yêu cầu Node.js 22.22+).
- **Go 1.22+** cho các template Go (tùy chọn đối với các hệ sinh thái khác).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** cho các template Python (tùy chọn đối với các hệ sinh thái khác).
- **Rust (`rustup` / `cargo`)** cho các template Rust và `tauri-shell` (tùy chọn đối với các hệ sinh thái khác).
- **Godot 4.x (`godot`)** cho template game `godot` và **Perry / Rust** cho build native `bloom` (tùy chọn đối với các hệ sinh thái khác).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Tùy chọn | Mô tả |
| --- | --- |
| `-t, --template <id>` | Tự chọn base template (mặc định: `vite-react`) |
| `-w, --with <recipes>` | Danh sách recipe ID phân tách bằng dấu phẩy (ví dụ: `oxc,zustand`) |
| `--ui <recipe>` | Recipe ID thư viện UI (hoặc `none`; ví dụ `react-native-reusables` tự động bao gồm `nativewind`) |
| `--styling <recipe>` | Recipe ID hệ thống styling (hoặc `none`; ví dụ `nativewind`) |
| `-y, --yes` | Chế độ không tương tác; từ chối thư mục đích không trống (cần tên dự án) |
| `--force` | Ghi đè thư mục đích không trống mà không hỏi |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` hoặc `bun` cho bước cài đặt và các bước tiếp theo (mặc định: tự phát hiện; monorepo mặc định là `pnpm`) |
| `--install` / `--no-install` | Cài đặt dependencies sau khi tạo (`go mod tidy` / `uv sync`). Hỏi khi chạy tương tác; tắt khi dùng `-y` |
| `--git` / `--no-git` | Chạy `git init` và tạo commit đầu tiên. Hỏi khi chạy tương tác; tắt khi dùng `-y` |
| `--no-manifest` | Không ghi `zealakit.json` vào dự án |
| `--config <file>` | Nạp `defaults` từ một tệp JSON cấu hình chỉ định |
| `--stack <members>` | Cấu trúc liên kết đa ứng dụng (ví dụ: `web=next,api=hono`) |
| `--mode <mode>` | Cấu trúc liên kết đa ứng dụng cho `--stack`: `monorepo` (mặc định, Node workspace) hoặc `polyrepo` (các repo ngang hàng đa hệ sinh thái) |
| `--turbo` | Bật Turborepo (`turbo.json`) cho các bản khởi tạo monorepo |
| `--in-place` / `--here` | Khởi tạo trực tiếp vào thư mục hiện tại thay vì tạo `<project-name>/` |
| `--trust-external` | Tin cậy và tải các recipe ngoài qua path/`github:` ở chế độ không tương tác |
| `--json` | Chỉ dùng ở chế độ không tương tác (cần `-y`, `-w`, `--ui`, `--styling`, `--dry-run`, hoặc `--stack`): một kết quả JSON hoặc gói `{ ok: false, error }` trên stdout, stderr trống |
| `--dry-run` | Xem trước kế hoạch mà không ghi tệp |
| `-h, --help` | Hiển thị trợ giúp |
| `-V, --version` | Hiển thị phiên bản |

### Rules

- Tên dự án tuân theo quy tắc đặt tên npm (chữ thường, không khoảng trắng) và không được dùng các tên module dành riêng của Windows hoặc hệ sinh thái.
- Thư mục đã tồn tại và không trống sẽ hỏi trước khi ghi đè; với `-y` sẽ bị từ chối trừ khi có `--force`.
- Các recipe không hợp lệ hoặc xung đột sẽ bị từ chối **trước khi** bất kỳ tệp nào được ghi.
- Quá trình tạo sẽ chuẩn bị trong thư mục tạm, kiểm tra kết quả rồi mới commit — một lần chạy thất bại sẽ không để lại dự án mới bị ghi dở dang.
- `--dry-run` sử dụng cùng quy trình phân giải và kiểm tra như lần chạy thật, in ra bản xem trước và thoát với mã `0` khi sẵn sàng hoặc `3` khi bị chặn.

---

## `zealakit check`

Kiểm tra sự tuân thủ về cấu trúc, manifest, dependency, `.env` / `.env.example` chỉ chứa khóa, i18n, layout shell và skill/tài liệu AI agent đối chiếu với `zealakit.json` (mặc định chạy ngoại tuyến):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Thoát `0` khi tuân thủ và `3` khi có lỗi tuân thủ hoặc thiếu `zealakit.json`. Cũng kiểm tra từng thành viên stack workspace hoặc `--app <name>`.

---

## `zealakit skill`

Cài đặt agent skill đi kèm của Zealakit (`skills/zealakit/SKILL.md` và `reference.md`) vào `.agents/skills/zealakit/` (và symlink `.cursor -> .agents`) đồng thời quản lý các progressive skill (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. graphify)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

Duyệt các công cụ lập trình bên ngoài được tuyển chọn (`graphify`, `archify`, `dify`). Việc khám phá công cụ hoàn toàn **tùy chọn và chỉ đọc** (không bao giờ tự động cài vào cấu hình harness của máy chủ): bỏ qua tra cứu chủ động nếu đã có plugin, skill hoặc CLI tương đương, trừ khi được yêu cầu trực tiếp hoặc khi chạy kiểm tra tiền cài đặt. `guide` chạy **cổng bảo mật tiền cài đặt & chống prompt injection** ngoại tuyến kèm đánh dấu dữ liệu không tin cậy, còn `upgrade` theo dõi bản phát hành upstream bằng bộ nhớ đệm TTL cục bộ (`3`/`7`/`30` ngày, mặc định `7`) có dự phòng ngoại tuyến:

```bash
zealakit tools list
zealakit tools guide archify [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit deps`

Kiểm tra cập nhật phụ thuộc chỉ đọc, tùy chọn và lập kế hoạch nâng cấp theo giai đoạn cho Node, Go, Python và Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Không bao giờ tự chỉnh sửa manifest, lockfile hay chạy lệnh cài đặt; định tuyến lifecycle scripts và metadata bên ngoài qua `preInstallGate` và yêu cầu xác nhận rõ ràng từ người dùng trước khi chạy bất kỳ lệnh nâng cấp nào.

---

## `zealakit add`

Thêm recipe vào một dự án hiện có (yêu cầu `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` tạo lại dự án có và không có các recipe mới rồi chỉ áp dụng phần khác biệt. Các tệp bạn đã chỉnh sửa không bao giờ bị ghi đè âm thầm: các xung đột được liệt kê kèm bản vá để áp dụng thủ công (hoặc truyền `--overwrite-files`). Từ chối git tree chưa sạch trừ khi truyền `--force`. Tùy chọn: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: So sánh các dải dependency đã khai báo với kit hiện tại (`package | project | kit | source | status`, hoặc `--json`) mà không sửa đổi tệp.
- **`zealakit doctor`**: Kiểm tra toolchain Node/Go/Python (`uv`); bên trong một dự án đã tạo, đính kèm `diagnostics[]` tuân thủ, `.env` so với `.env.example`, `.cursor -> .agents` và các dependency đã cài đặt. Lỗi thoát với mã `3`.
- **`zealakit info --json`**: In ra templates, recipes, ecosystems, categories và quy tắc tương thích (`schemaVersion: 5`). Các bộ lọc (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) kết hợp theo ngữ nghĩa AND.
- **`zealakit mcp --root <dir>`**: Chạy máy chủ MCP qua stdio giới hạn trong `--root` (`--read-only`, `--allow-network`, `--allow-destructive`) — xem [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md).

---

## Configuration (`zealakit.json` & Defaults)

Mỗi dự án được tạo đều ghi lại `kitVersion`, `template`, `recipes`, `requestedRecipes` và `createdAt` trong `zealakit.json`. `$schema` trỏ tới `./node_modules/zealakit/schema/zealakit.schema.json` khi có sẵn cục bộ, hoặc quay về URL schema gắn với `kitVersion`. Tắt bằng `--no-manifest`.

Các giá trị mặc định được nạp từ `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` và `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Mã  | Ý nghĩa                                                                  |
| --- | ------------------------------------------------------------------------ |
| `0` | Thành công, hoặc người dùng đã hủy lời nhắc tương tác                    |
| `1` | Lỗi nội bộ không mong muốn                                               |
| `2` | Cách dùng không hợp lệ (cờ không xác định, giá trị sai, recipe xung đột) |
| `3` | Lỗi kiểm tra hợp lệ, tương thích hoặc kiểm tra dự án                     |

Mã thoát là một phần của cam kết ổn định — xem [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md).
