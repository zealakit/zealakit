# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Tài liệu tham chiếu đầy đủ về lệnh, quy tắc cấu hình và mã thoát cho `zealakit` (`v1.0.0-beta.13`).

## Yêu cầu

- **Node.js 22.12+** cho CLI (template `nuxt` yêu cầu Node.js 22.22+).
- **Toolchain tùy chọn theo hệ sinh thái:** Go 1.22+ · Python 3.11+ & [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust cho build native `bloom`.

## Bản đồ lệnh

| Nhóm                     | Lệnh                                             |
| ------------------------ | ------------------------------------------------ |
| Khởi tạo                 | `create`, `add`, `recipe`                        |
| Kiểm tra & bảo trì       | `check`, `deps`, `outdated`, `doctor`            |
| Phân tích & workflow     | `analyze`, `plan`, `review`, `workflow`          |
| Satellite & thiết lập    | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, tools & tích hợp | `skill`, `tools`, `mcp`, `info`                  |

---

## Khởi tạo

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # hướng dẫn tương tác
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # không tương tác
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # chỉ xem trước
```

| Tùy chọn | Mô tả |
| --- | --- |
| `-t, --template <id>` | Base template id (mặc định: `vite-react`) |
| `-w, --with <recipes>` | Danh sách recipe ID phân tách dấu phẩy (ví dụ: `oxc,zustand`) |
| `--ui <recipe>` | Recipe ID thư viện UI (hoặc `none`; `react-native-reusables` tự kèm `nativewind`) |
| `--styling <recipe>` | Recipe ID hệ thống styling (hoặc `none`) |
| `-y, --yes` | Không tương tác; từ chối thư mục đích không trống (cần tên dự án) |
| `--force` | Ghi đè thư mục đích không trống |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` hoặc `bun` (monorepo mặc định `pnpm`) |
| `--install` / `--no-install` | Cài dependencies (`go mod tidy` / `uv sync`); tắt với `-y` trừ khi truyền `--install` |
| `--git` / `--no-git` | Chạy `git init` và commit đầu tiên; tắt với `-y` trừ khi truyền `--git` |
| `--no-manifest` | Không ghi `zealakit.json` |
| `--config <file>` | Đọc `defaults` từ tệp JSON chỉ định |
| `--stack <members>` | Cấu trúc đa ứng dụng (ví dụ: `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (mặc định, Node workspace) hoặc `polyrepo` (repo ngang hàng đa hệ sinh thái) |
| `--turbo` | Bật Turborepo (`turbo.json`) cho monorepo |
| `--in-place` / `--here` | Khởi tạo tại thư mục hiện tại thay vì `<project-name>/` |
| `--trust-external` | Cho phép tải external recipe qua path/`github:` không tương tác |
| `--dry-run` | Xem trước không ghi tệp (`0` sẵn sàng, `3` bị chặn) |
| `--json` | Xuất đúng một JSON trên stdout, stderr trống (cần `-y`, `-w`, `--ui`, `--styling`, `--dry-run`, hoặc `--stack`) |
| `-h, --help` / `-V, --version` | Hiển thị trợ giúp hoặc phiên bản |

**Hành vi:** Tên dự án theo chuẩn npm (chữ thường, không khoảng trắng). Recipe sai/xung đột bị chặn trước khi ghi file. Dữ liệu được stage ở thư mục tạm, kiểm tra rồi mới commit nguyên tử.

### `zealakit add <recipes...> [options]`

Thêm recipe vào dự án đã có (yêu cầu `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # xem diff trước khi xác nhận
zealakit add vitest --dry-run           # chỉ xem trước
zealakit add docker -y --json           # không tương tác, xuất JSON
```

Không bao giờ ghi đè âm thầm tệp đã chỉnh sửa — xung đột hiển thị bản vá thủ công (hoặc dùng `--overwrite-files`). Từ chối git tree bẩn trừ khi truyền `--force`. Cờ: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Tạo và kiểm tra external recipe thuần dữ liệu (không thực thi mã). Xem [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md).

`zealakit recipe resolve <intent> --json` chọn recipe tương thích cho một intent trong dự án sẵn có. `fetch-client` có thể resolve thành `axios`. `relational-storage` chỉ resolve thành `drizzle-orm` trên template tương thích. Xem trước bằng `zealakit add <recipe> --dry-run` trước khi áp dụng. [Phần đi hết feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.vi-VN.md) nêu các lệnh Contact Desk đã kiểm tra.

---

## Kiểm tra & Bảo trì

### `zealakit check [dir]`

Kiểm tra tuân thủ ngoại tuyến gồm cấu trúc, `zealakit.json`, dependencies, `.env` / `.env.example` chỉ chứa khóa, namespace/LFS bản địa hóa (với `scope: game`) và agent skills:

```bash
zealakit check               # kiểm tra cấu trúc & quy chuẩn
zealakit check --strict      # nâng cảnh báo thành lỗi
zealakit check --fix         # tự sửa mục auto-fixable (git sạch hoặc --force)
zealakit check --json        # chẩn đoán có cấu trúc (`schemaVersion: 1`)
```

Kiểm tra cả các thành viên stack workspace (hoặc `--app <name>`). Thoát `0` khi đạt, `3` khi có lỗi hoặc thiếu `zealakit.json`.

### `zealakit deps`

Kiểm tra cập nhật phụ thuộc chỉ đọc, tùy chọn và lập kế hoạch nâng cấp theo giai đoạn cho Node, Go, Python và Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Không sửa manifest/lockfile hay chạy lệnh cài đặt; định tuyến lifecycle scripts và metadata ngoài qua `preInstallGate`, bắt buộc người dùng xác nhận trước khi nâng cấp.

### `zealakit outdated` & `zealakit doctor`

- **`zealakit outdated`**: So sánh dải dependency khai báo với kit hiện tại mà không sửa file (`--cwd`, `--json`).
- **`zealakit doctor`**: Kiểm tra toolchain Node/Go/Python (`uv`); bên trong dự án đã tạo, kèm `diagnostics[]`, kiểm tra `.env`, `.cursor -> .agents` và deps đã cài. Thoát `3` khi lỗi.

---

## Phân tích & Workflow

Các lệnh offline không cần LLM, xuất packet `--json` hoặc `--prompt` tất định (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Packet khám phá và phân tích nghiệp vụ hợp nhất:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` tạo các tài liệu khởi đầu còn thiếu trong `docs/product/` mà không ghi đè tệp hiện có.

### `zealakit plan`

Packet lập kế hoạch theo giai đoạn Product Factory (khác với `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` tạo tệp gốc `docs/product/plan.md` cùng `docs/product/plans/01-foundation.md`.

### `zealakit review`

Kiểm toán cô lập ngoại tuyến kết hợp bảo mật, manifest/license, doc/drift, `zealakit check` và trạng thái git (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Fail-closed với mã thoát `3` khi gặp `P0`/lỗi bảo mật. Xuất kèm `resourceBudget` tính từ RAM/CPU máy.

Lệnh artifact tách khỏi review report. Xem trước bằng `zealakit review --init-artifacts F-EXPORT --dry-run`, ghi inventory bằng cùng lệnh nhưng bỏ `--dry-run`, rồi chạy `zealakit review --check-artifacts --feature F-EXPORT`. Chấp nhận artifact đã pass bằng `zealakit review --record-artifact <id>`. Ảnh chụp và video còn cần `--approve-creative` từ người dùng. Xem [Kiểm tra deliverable](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.vi-VN.md).

### `zealakit workflow [spec...]`

Bộ điều phối mỏng ủy quyền trực tiếp sang `/zlk-*` cho nhánh phần mềm và media/3D với một gốc `analyze` dùng chung, không tự tạo dotfolder (không tạo `.zlak-flow/`), mặc định `none` cho bước không gọi và `default model` khi bỏ trống model:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

Cú pháp rút gọn chấp nhận `-`, `,`, `;`, `|`, `->` và xuống dòng. Các cờ chính:

| Tùy chọn | Mô tả |
| --- | --- |
| `--spec <text>` | Chuỗi rút gọn bước/model hoặc prompt |
| `--branch <mode>` | `software` (mặc định), `media`, hoặc `both` |
| `--steps <list>` | Danh sách bước kích hoạt (`analyze,design,plan,coding,media,review,commit`), `all`, hoặc `none` |
| `--coder <profile>` / `--model <id>` | Ghi đè coder hoặc model toàn workflow |
| `--step-models <map>` | Ghi đè model theo từng bước (`step=model,step2=model2`) |
| `--review-deep` | Ủy quyền bước review sang `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | Trần vòng lặp (tối đa: `5`) và vòng hiện tại (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Giới hạn sub-agent và trọng số (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | Mặc định `off` (chạy thẳng); `per-step` dừng sau mỗi bước |
| `--approve <gate>` | Duyệt cổng `commit`, `media-export`, hoặc `step:<step>` (lặp được) |
| `--external-export` / `--user-prompt <text>` | Yêu cầu duyệt xuất ngoài / dò ý định xác nhận từng bước |
| `--dry-run` / `--json` / `--prompt` | Xem trước không ghi đĩa hoặc xuất packet có cấu trúc |
| `--summary` / `--feature <id>` | Bản bàn giao feature dạng gọn; phải dùng cả hai cờ. `--json` không kèm `--summary` thoát `2` |

---

## Satellite & Thiết lập

Các gói satellite gọi theo nhu cầu sẽ in prompt xác nhận 3 lựa chọn (thoát `3`) khi chưa cài — không bao giờ tự cài đặt:

- **`zealakit uxui`** — spec UX/UI thuần text (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — spec offline, storyboard, cue sheet & QA (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — cấu trúc scene 3D, ngân sách PBR/LOD & kiểm toán (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — hiện pack đã cài, rồi thêm pack còn thiếu và gỡ pack không còn được chọn. `--all` giữ mọi pack. `--packs` giữ danh sách nối bằng dấu phẩy. `--packs none` gỡ mọi pack do setup cài. `--dry-run` in kế hoạch thêm và gỡ, không đổi pack.

---

## Skills, Tools, MCP & Info

### `zealakit skill`

Cài skill định tuyến đi kèm vào `.agents/skills/zealakit/` (symlink `.cursor -> .agents`) và quản lý 8 progressive skills tùy chọn (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Cài plugin host đi kèm. `zealakit plugin install` cài mọi host được phát hiện. Tên host cài một trong `claude`, `codex`, `dsh`, `antigravity`, hoặc `grok`. Chạy lại cùng lệnh để làm mới plugin đã cài. `--force` cài lại plugin host đã có.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse Catalog)

Khám phá công cụ ngoài tuyển chọn (`graphify`, `archify`, `dify`, `sculta`), hoàn toàn tùy chọn và chỉ đọc. Bỏ qua tra cứu chủ động nếu đã có công cụ/skill tương đương, trừ khi được yêu cầu hoặc khi chạy cổng bảo mật tiền cài đặt:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` tìm plugin, skill hoặc tool 3D đã có. Nếu đã có thì dùng cái đó. Nếu chưa có thì gợi ý Sculta. Zealakit không tự cài Sculta.

### `zealakit mcp` & `zealakit info`

- **`zealakit mcp --root <dir>`**: Chạy máy chủ MCP stdio giới hạn trong `--root` (`--read-only`, `--allow-network`, `--allow-destructive`). Xem [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md).
- **`zealakit info --json`**: Xuất templates, recipes, ecosystems, categories và quy tắc tương thích (`schemaVersion: 5`). Bộ lọc (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) kết hợp theo AND. Truyền `--protocol --json` để xem trạng thái Satellite Protocol v1.

---

## Cấu hình (`zealakit.json` & Mặc định)

Dự án sinh ra ghi `kitVersion`, `template`, `recipes`, `requestedRecipes` và `createdAt` trong `zealakit.json` (tắt bằng `--no-manifest`). Mặc định CLI đọc từ `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, hoặc `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Mã thoát

| Mã  | Ý nghĩa                                                     |
| --- | ----------------------------------------------------------- |
| `0` | Thành công, hoặc người dùng hủy lời nhắc tương tác          |
| `1` | Lỗi nội bộ không mong muốn                                  |
| `2` | Sai cú pháp (cờ lạ, giá trị lỗi, recipe xung đột)           |
| `3` | Lỗi kiểm tra hợp lệ, tương thích, cổng bảo mật hoặc `check` |

Mã thoát thuộc hợp đồng ổn định — xem [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md).
