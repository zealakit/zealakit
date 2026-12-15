# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**Trạng thái tài liệu:** Đã triển khai / Lịch sử (`1.0.0-beta.6` trên `feat/ai-agent-compliance-pivot`)  
**Repository:** `zealakit` (root workspace)  
**Commit cơ sở:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Cột mốc mục tiêu:** `1.0.0-beta.6` (chuyển hướng + engine tuân thủ + gia cố P0/P1) → `1.0.0` (hợp đồng ổn định)  
**Ngày:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit hiện hoạt động như một công cụ khởi tạo dự án đa hệ sinh thái (Node/TypeScript, Go, Python) dựa trên recipe, bao gồm bốn package (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), bốn bề mặt (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 template cơ sở và 43 recipe có thể kết hợp.

Khoảng 5.300 dòng mã trên `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` và 18 module hằng số chỉ dùng cho discovery triển khai **Project Discovery** — một bộ câu hỏi tất định, engine chấm điểm template/recipe theo trọng số và kho lưu phản hồi phiên cục bộ ban đầu được xây dựng để giúp người dùng không chuyên kỹ thuật chọn stack.

### 1.2 Why Pivot Now

1. **Khớp ý định dư thừa:** Các AI coding agent (Claude Code, Cursor, Codex, OpenCode) đã tự suy luận lựa chọn stack trực tiếp từ ngữ cảnh repository và yêu cầu ngôn ngữ tự nhiên. Việc duy trì các cây câu hỏi, trọng số chấm điểm và metadata profile song song bên trong Zealakit lặp lại quá trình suy luận mà agent vốn thực hiện tự nhiên, đồng thời tạo ra bề mặt lớn (`profiles`, `discovery`, công cụ MCP `recommend`, 16 bộ unit test) làm chậm quá trình thêm template và hệ sinh thái mới (lưu ý các template Python hiện đặt `discoverable: false` và thiếu độ phủ Discovery).
2. **Điều mà agent và đội ngũ thực sự thiếu:** Agent cần **thực thi tất định và cấu trúc có thể kiểm chứng**, không phải một trình hướng dẫn đề xuất:
   - Kiểm tra danh mục có cấu trúc (`info --json`, `list_templates`, `list_recipes`).
   - Xem trước dry-run bắt buộc (`plan --json`, `add --dry-run --json`) trước khi ghi ra đĩa.
   - Một **trình kiểm tra cấu trúc & tuân thủ** rõ ràng, fail-closed (`zealakit check` `[NEW]` + `zealakit doctor` được nâng cấp) trả về chẩn đoán máy đọc được (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) để agent có thể xác minh và tự sửa dự án được tạo trong một vòng lặp tất định (tuân theo kỷ luật agent-workflow của `archify`: thực thi theo skill, hợp đồng JSON có cấu trúc, lập kế hoạch trước khi ghi và xác minh cấu trúc tự động).
   - Một **Zealakit Agent Skill (`SKILL.md`)** hạng nhất cho người dùng, hướng dẫn agent chính xác quy trình inspect → plan → gate → verify → remediate → stop.
3. **Nợ gia cố bảo mật trước `1.0.0`:** Một cuộc kiểm toán toàn bộ codebase đã phát hiện các lỗ hổng P0/P1 trong việc kiểm soát tin cậy recipe bên ngoài (thực thi network/tar trước khi người dùng xác nhận), giới hạn đường dẫn `plan` của MCP, leo thang `install: true` trong `zealakit.config.json`, cô lập registry adapter giữa các instance `createZealakit()`, hỏng mảng/comment TOML của Python, lỗ hổng bảo mật/rollback của `monitor/server.ts`, và sự đồng bộ CI/schema của Python.

### 1.3 Strategic Direction

Định vị lại Zealakit thành một **AI-Agent-First Project Scaffolder & Structure Compliance Tool** (Công cụ khởi tạo dự án ưu tiên AI Agent & kiểm tra tuân thủ cấu trúc) nhằm:

1. **Loại bỏ hoàn toàn `discovery`**, thu gọn độ phức tạp của `@zealakit/core` và CLI đồng thời mở khóa khả năng đồng bộ nhanh hơn giữa các hệ sinh thái (Node, Go, Python).
2. **Nâng tuân thủ cấu trúc thành năng lực cốt lõi của sản phẩm** thông qua `zealakit check` `[NEW]`, `zealakit doctor` được nâng cấp và MCP `check` `[NEW]`.
3. **Phát hành Agent Skill hạng nhất cho người dùng** (`skills/zealakit/SKILL.md` `[NEW]`) cùng các công cụ MCP được gia cố và hợp đồng `--json` chuẩn hóa.
4. **Bảo toàn 100% trải nghiệm CLI thủ công cho con người** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), toàn bộ 14 `templates/`, toàn bộ 43 `recipes/`, và toàn bộ scaffolding cho agent trong dự án được tạo (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Ngữ cảnh:** Được gọi bên trong một thư mục trống hoặc dự án Zealakit hiện có qua `zealakit mcp` hoặc shell CLI (`--json`), được hướng dẫn bởi `skills/zealakit/SKILL.md` `[NEW]`.
- **Hành trình:**
  1. **Inspect:** Đọc `zealakit.json` (nếu chỉnh sửa dự án hiện có) hoặc truy vấn `list_templates` / `list_recipes` (MCP) hoặc `zealakit info --json` (CLI) để xác định template ID, recipe ID hợp lệ, xung đột tương thích và chuỗi `dependsOn`.
  2. **Plan (dry-run bắt buộc):** Chạy `plan` (MCP) hoặc `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` và kiểm tra `blockers`, `warnings`, `files`, `packageChanges` và `changes` (diff của `conflict`).
  3. **Gate & Execute:** Chỉ tiếp tục `create` (với `confirm: true`) hoặc `add` (với `dryRun: false`) khi `blockers` rỗng và ý định người dùng đã được xác nhận. Không bao giờ truyền `--trust-external` hoặc `--overwrite-files` khi chưa có sự đồng ý rõ ràng của người dùng.
  4. **Verify:** Chạy `check` (MCP) hoặc `zealakit check --json` (cùng `outdated --json` trên dự án hiện có) để xác minh bố cục, tài liệu agent, symlink `.cursor`, tệp recipe, sự khớp nối manifest và các khóa `.env`.
  5. **Targeted Remediate:** Chạy `zealakit check --fix --json` (hoặc MCP `check` với `fix: true`) cho các mục có `autoFixable: true`, hoặc áp dụng chỉnh sửa theo `fixHint` tại `path`, sau đó chạy lại `check --json`.
  6. **Stop:** Dừng sau tối đa 2 vòng khắc phục, khi còn `blockers` chưa giải quyết, khi git tree bẩn chặn `add`, hoặc khi có xung đột tệp do người dùng chỉnh sửa cần lựa chọn từ con người.

### 2.2 Persona 2 — Human Developer

- **Ngữ cảnh:** Chạy `zealakit` tương tác trong terminal hoặc qua cờ/script shell.
- **Hành trình:**
  1. Chạy `zealakit create my-app` và đi thẳng vào phần chọn template/recipe bằng `@clack/prompts` (không có bộ chọn chế độ Discovery).
  2. Hoặc chạy các luồng tất định bằng cờ: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api`, hoặc recipe bên ngoài (`-w ./local-recipe` / `-w github:org/repo`).
  3. Duy trì dự án theo thời gian với `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` và `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Ngữ cảnh:** Chuẩn hóa kiến trúc multi-repo hoặc multi-app workspace, AI agent skill và độ mới của dependency trên toàn đội ngũ.
- **Hành trình:**
  1. Thêm `zealakit check --strict --json` vào pipeline CI/PR để mọi sai lệch trong `AGENTS.md`, `.agents/skills/*`, symlink `.cursor`, tệp recipe bắt buộc, script hoặc khóa `.env.example` làm build thất bại kèm chẩn đoán khả thi.
  2. Biên soạn preset dùng chung của công ty (`./zealakit.config.json`) và recipe bên ngoài dạng khai báo (`recipe.json` được xác thực qua `zealakit recipe validate`).
  3. Duy trì dependency nội bộ của kit bằng `pnpm monitor` (`monitor/server.ts`) và sử dụng `zealakit/api` trong cổng thông tin lập trình viên nội bộ hoặc script tự động hóa.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **Giữ 100%** | Toàn bộ 14 template (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) và toàn bộ 43 recipe (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **Giữ & Gia cố** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, symlink `.cursor -> .agents`, chèn `scaffold/agent-entry.md`, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **Giữ & Nâng cấp** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **Giữ & Đồng bộ** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **Giữ** | `create` (tương tác, cờ, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **Thêm (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, công cụ MCP `check`, chẩn đoán có cấu trúc `zealakit.project.check()`, nâng cấp `doctor`. |
| **Consumer Agent Skill** | **Thêm (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, đổi tên skill bảo trì kit `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **Nâng cấp** | Cổng tin cậy recipe bên ngoài, xác thực archive/cache/Python/Go, giới hạn đường dẫn MCP & lọc schema, bảo vệ `install` trong config, cô lập registry adapter, parser/editor TOML Python, bảo mật & rollback `monitor/`, đồng bộ CI/schema Python. |

### 3.2 Out-of-Scope / Non-Goals

- **Bộ câu hỏi ý định hoặc engine chấm điểm stack:** Zealakit không hỏi các câu hỏi sản phẩm phi kỹ thuật hay xếp hạng stack bằng trọng số heuristic.
- **Sinh mã logic nghiệp vụ ứng dụng ở mức AST:** Recipe áp dụng overlay, gộp manifest và biến đổi tệp tất định; Zealakit không sinh domain model, route hoặc CRUD handler từ schema.
- **Telemetry từ xa hoặc phân tích đám mây:** Không có dữ liệu sử dụng, chỉ số phản hồi hoặc nội dung dự án nào được gửi qua mạng.
- **Lint repo tùy ý không thuộc Zealakit:** `zealakit check` xác thực các repository được quản lý bởi `zealakit.json` (v1) hoặc `zealakit-stack.json` (v2); với thư mục không có manifest, lệnh báo cáo `isZealakitProject: false` một cách sạch sẽ (trong khi `zealakit doctor` vẫn báo cáo tình trạng runtime Node/Go/Python cục bộ).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | AI agent chọn template/recipe trực tiếp; loại bỏ ~5.3k LOC và sự phụ thuộc profile khi khởi động. | `zealakit info --json` / `zealakit/api` `metadata.*` + suy luận của agent theo `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 tệp hằng số trong `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Chỉ được dùng bởi bộ câu hỏi Discovery, engine chấm điểm và bộ lọc Discovery của `info`. | Hằng số giữ lại: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` trên `create`/`info`, `zealakit discovery` | `create` tương tác đi thẳng vào prompt chọn template/recipe thủ công; kho lưu phản hồi CLI không còn cần thiết. | `zealakit create` (tương tác/cờ) và `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | Không có `profiles/`, `capabilities` và `projectTypes` không còn nguồn chân lý; nâng `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | Loại bỏ API đề xuất có trạng thái/phi trạng thái dư thừa; giữ `ScaffoldValidationError` & `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 tệp unit test | Tài liệu hợp đồng chết sau khi Discovery bị gỡ bỏ. | `schema/check.schema.json` `[NEW]` và cập nhật `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`. |

> **Lưu ý bảo toàn rõ ràng:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, tính năng phát hiện manifest của `monitor/` (`discoverManifests`), và gợi ý UI cho prompt thủ công (`hint: "Recommended"` trong `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) **không** thuộc Project Discovery và được giữ nguyên vẹn.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — `create` thủ công trực tiếp & dựa trên cờ:**
  - `zealakit create` ở chế độ tương tác đi thẳng vào bước chọn template/recipe thủ công bằng `@clack/prompts` mà không qua bộ chọn chế độ Discovery.
  - Chế độ phi tương tác hỗ trợ `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json`, và `-y/--yes`.
  - _Tiêu chí nghiệm thu:_ Chạy `zealakit create --discover` thoát với `ExitCode.USAGE` (`2`) trỏ tới `zealakit create`; toàn bộ unit test, scaffold test và contract test `create --json` không liên quan discovery đều đạt.

- **FR-02 (`P0`) — `add` tăng dần & khởi tạo `stack` đa ứng dụng:**
  - `zealakit add <recipes...>` tính toán diff so với baseline sạch + stage đích, mặc định bảo toàn các tệp do người dùng chỉnh sửa (xuất unified diff), hỗ trợ `--overwrite-files` (có sao lưu), `--dry-run`, `--json`, `--force` (khi git tree bẩn), và `--app <name>` cho stack workspace.
  - `zealakit create <name> --stack <spec>` tạo workspace đa ứng dụng với `zealakit.json` gốc (`schemaVersion: 2`).
  - _Tiêu chí nghiệm thu:_ `create --stack ... --json` kế thừa mặc định cấu hình đã phân giải và `yes: true`, ghi JSON hợp lệ theo `schema/stack-result.schema.json`; `applyAddPlan` bọc bước khôi phục rollback trong `try/catch` để lỗi khôi phục cục bộ không bao giờ che lấp lỗi gốc.

- **FR-03 (`P1`) — Quy trình `preset` phân lớp & `recipe` bên ngoài:**
  - `zealakit preset list/save/remove` hỗ trợ cấu hình phân lớp giữa cấu hình người dùng (`$XDG_CONFIG_HOME/zealakit/config.json`) và `./zealakit.config.json`.
  - `zealakit recipe init` hỗ trợ `--ecosystem <node|go|python>` (từ chối giá trị không hợp lệ thay vì âm thầm mặc định về `node`), và `zealakit recipe validate` xác thực `recipe.json` theo quy tắc của Node, Go và Python.
  - _Tiêu chí nghiệm thu:_ `readConfigFile` phân biệt lỗi quyền hệ thống tệp (`EPERM`/`EACCES`) với JSON không hợp lệ; `removePreset` chỉ xóa `presets.json` cũ sau khi `writeUserPresets` thành công; cả `defaults.packageManager` và `defaults.pm` đều được chấp nhận.

- **FR-04 (`P1`) — Metadata danh mục tinh gọn (`info` v5):**
  - `zealakit info` / `getInfo()` trả về các hệ sinh thái, scope, UI framework, danh mục recipe, template, recipe và quy tắc tương thích theo `INFO_SCHEMA_VERSION = 5`, loại bỏ Discovery profile, `projectTypes` và `capabilities`.
  - `getInfo()` cache `checkRecipeCompatibility` cho mỗi lần gọi thay vì lặp lại 3× lượt quét hệ thống tệp đồng bộ `O(T × R)`.
  - _Tiêu chí nghiệm thu:_ `zealakit info --json` xác thực sạch sẽ với `schema/info.schema.json` đã cập nhật; `zealakit info --discover`, `--project-type` và `--capability` thất bại rõ ràng với `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Toàn vẹn danh mục Template & Recipe:**
  - Toàn bộ 14 template (`node`, `go`, `python`), 43 recipe, `overlays/<overlayId>/`, gộp `srcDir` (ví dụ `app/` của Nuxt), và `scripts/sync-shared-skills.ts` (`repo-docs`) hoạt động giống hệt sau khi gỡ bỏ Discovery.
  - _Tiêu chí nghiệm thu:_ `pnpm check:skills` đạt; `inventory.ts`, `copy.ts` và các kiểm tra cấu trúc dùng chung một quy tắc nhất quán cho `_gitignore` (gốc và lồng nhau) và `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Tài liệu Agent & Engine biến đổi tin cậy:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) xử lý ký tự xuống dòng CRLF và các mẫu `$` (`$&`, `$$`, `$1`) bên trong `agent-entry.md` mà không bị hỏng hay rơi rớt âm thầm.
  - `stringifyJsonDocument` xuất JSON hợp lệ khi object hoặc array chứa `undefined`.
  - _Tiêu chí nghiệm thu:_ Unit test xác minh việc chèn `AGENTS.md` định dạng CRLF, bảo toàn nguyên văn `$&`/`$1` trong `agent-entry.md`, và đầu ra JSON hợp lệ cho các thuộc tính/phần tử `undefined`.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Engine kiểm tra cấu trúc & tuân thủ tất định (`zealakit check` `[NEW]`):**
  - Cung cấp lệnh CLI `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) và engine lõi (`packages/core/src/project/check.ts` `[NEW]`, mở qua `zealakit.project.check()`).
  - Đánh giá mức độ tuân thủ từ `zealakit.json` (v1) hoặc `zealakit-stack.json` (v2) cùng metadata của template/recipe qua năm hạng mục:
    1. **`manifest`:** tính hợp lệ của `zealakit.json` / `zealakit-stack.json`, template/recipe ID đã biết, tính cập nhật của phiên bản kit, ghim SHA cho recipe bên ngoài.
    2. **`layout`:** không rò rỉ các thư mục meta của kit (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), tuân thủ gộp `srcDir` (không có `src/` thừa trên `nuxt`), hiện diện các tệp template/recipe (chuẩn hóa `_gitignore` → `.gitignore`), không có symlink thoát ra ngoài realpath của dự án, và bất kỳ `StructureRuleSet` khai báo tùy chọn nào trên template/recipe.
    3. **`agent-skills`:** tính hợp lệ của thư mục `.agents/`, symlink tương đối `.cursor` trỏ đúng nghĩa đen tới `.agents` bên trong thư mục gốc, sự hiện diện của `AGENTS.md`/`CLAUDE.md`, sự hiện diện nội dung `scaffold/agent-entry.md` của mọi recipe đã áp dụng bên trong `AGENTS.md`/`CLAUDE.md`, sự hiện diện của `.agents/skills/<name>/SKILL.md` cho mọi template/recipe, và profile `repo-docs` + `scripts/check-docs.mjs` khi `docs`/`docs-go`/`docs-python` được áp dụng.
    4. **`dependencies`:** sự hiện diện của tệp manifest (`package.json`, `go.mod`, `pyproject.toml`), các package/module và script được khai báo theo yêu cầu của recipe đã áp dụng, và trạng thái cài đặt (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** sự hiện diện của `.env.example` (khi recipe phát sinh phần env), kiểm tra tồn tại `.env`, và sự khớp khóa giữa `.env.example` và `.env`.
  - _Tiêu chí nghiệm thu:_ Chạy chỉ-đọc và ngoại tuyến trong < 200ms trên dự án điển hình mà không cần tạo bản sao tạm; không bao giờ ném ngoại lệ với tệp không đọc được hoặc manifest sai định dạng; hỗ trợ stack workspace (`--app <name>` hoặc toàn bộ thành viên).

- **FR-08 (`P0`) — Hợp đồng JSON `StructureDiagnostic` khả thi & chế độ `--strict`:**
  - `zealakit check --json` xuất envelope đã được xác thực schema (`schema/check.schema.json` `[NEW]`) chứa `summary` (`errors`, `warnings`, `info`, `autoFixable`) và `diagnostics: StructureDiagnostic[]`, trong đó mỗi mục gồm `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` và `autoFixable`.
  - Mã thoát: `0` khi không có chẩn đoán `error` (và không có `warn` khi bật `--strict`); `3` khi có bất kỳ `error` nào (hoặc có `warn` khi bật `--strict`); `2` cho lỗi cú pháp sử dụng; `1` cho lỗi nội bộ.
  - _Tiêu chí nghiệm thu:_ Được xác thực với `schema/check.schema.json` `[NEW]` cho các fixture Node, Go, Python và stack trong `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Tự động khắc phục cấu trúc an toàn (`--fix`):**
  - `zealakit check --fix` chỉ sửa chữa các lỗi cấu trúc có `autoFixable: true`: tạo lại symlink `.cursor -> .agents`, chèn lại các phần `agent-entry.md` bị thiếu vào `AGENTS.md`/`CLAUDE.md`, khôi phục các tệp `.agents/skills/*` bị thiếu từ kit, và sao chép `scripts/check-docs.mjs` bị thiếu.
  - `--fix` không bao giờ ghi đè mã nguồn người dùng, `.env`, hoặc `package.json`/`go.mod`/`pyproject.toml`, và từ chối git tree bẩn trừ khi có `--force`.
  - _Tiêu chí nghiệm thu:_ Trả về `appliedFixes` trong đầu ra JSON và đánh giá lại chẩn đoán sạch sẽ sau khi áp dụng bản sửa.

- **FR-10 (`P1`) — Nâng cấp `zealakit doctor`:**
  - Tích hợp đầy đủ kiểm tra runtime/toolchain (sửa kiểm tra semver minor/patch của Node trong `apps/cli/src/doctor.ts:55-64`, `detectGoEnvironment` cho Go, và `detectPythonEnvironment` nâng cấp cho Python) cùng báo cáo tuân thủ cấu trúc mới (chẩn đoán `project` / `stack`).
  - _Tiêu chí nghiệm thu:_ `schema/doctor.schema.json` mô hình hóa chính xác `python`, `stack` và chẩn đoán tuân thủ dự án; `doctor --json` vượt qua xác thực schema trên cả 3 hệ sinh thái.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Zealakit Agent Skill cho người dùng (`skills/zealakit/SKILL.md` `[NEW]`):**
  - Đổi tên skill bảo trì hiện có `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` để loại bỏ nhầm lẫn về tên/mục đích.
  - Tạo skill cho người dùng `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, đóng gói bên trong npm package `zealakit` được phát hành (`"skills"` trong `package.json:files`), tài liệu hóa vòng lặp vận hành của agent: Bước 0 Kiểm tra & nâng cấp phiên bản trước khi chạy → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Điều kiện dừng.
  - Cung cấp `zealakit skill install [--dir <path>]` `[NEW]` (và tùy chọn cài đặt vào `.agents/skills/zealakit/` trong lúc scaffold/check) để dự án và agent harness có thể cài đặt/đồng bộ skill cục bộ.
  - _Tiêu chí nghiệm thu:_ Skill vượt qua kiểm tra phong cách/liên kết của `repo-docs`; một agent chỉ thực thi dựa trên hướng dẫn của `SKILL.md` hoàn thành được vòng lặp `plan` → `create` → `add` → `check` với các cờ và tên công cụ MCP hợp lệ.

- **FR-12 (`P0`) — Gia cố MCP Server (`apps/mcp/src/server.ts`):**
  - Cung cấp 8 công cụ: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (gỡ bỏ `recommend` và `list_templates.discovery`).
  - Thực thi `resolveInsideRoot` trên **tất cả** công cụ mang đường dẫn bao gồm `plan` (ngăn chặn dò tìm tồn tại `../../etc`), sửa lỗi `rel.startsWith("..")` (`..foo`), loại bỏ các thuộc tính đầu vào không khai báo trong `validateInputSchema`, xác thực envelope JSON-RPC 2.0 & `id`, phục hồi sau các lệnh ghi bị từ chối trong `queue` yêu cầu, và xử lý lỗi `input`.
  - _Tiêu chí nghiệm thu:_ `tests/unit/mcp.test.ts` xác minh cả 8 công cụ, từ chối vượt đường dẫn ở `plan`, chấp nhận `..foo`, loại bỏ khóa thừa, và thực thi công cụ `check`.

- **FR-13 (`P1`) — Envelope CLI `--json` chuẩn hóa:**
  - Mọi lệnh hỗ trợ `--json` (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) xuất JSON hợp lệ ra `stdout` cho cả trạng thái thành công và lỗi, không rò rỉ văn bản thuần ra `stderr` khi truyền `--json`.
  - Envelope lỗi được chuẩn hóa theo `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (riêng `info --json` giữ `{ schemaVersion, command, filters, data }` khi thành công và dùng envelope lỗi khi gặp lỗi sử dụng).
  - _Tiêu chí nghiệm thu:_ Mọi lỗi sử dụng/xác thực sớm ở chế độ `--json` trên tất cả các lệnh đều xuất JSON phân tích được ra `stdout` khớp schema và để trống `stderr`.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — Cổng tin cậy recipe bên ngoài & gia cố Archive:**
  - Trong `create`, `add`, `outdated`, `doctor` và `check`, phân tích spec bên ngoài và kiểm tra cache cục bộ **trước khi** thực hiện bất kỳ truy xuất mạng hay giải nén `tar` nào; yêu cầu `--trust-external` (phi tương tác) hoặc prompt tương tác (`initialValue: false` ở cả `create` và `add`) trước tiên. Thêm `--trust-external` vào `outdated` và `check`.
  - Từ chối `.` và `..` trong `GITHUB_NAME`, stream byte archive với ngắt cứng tại `maxArchiveBytes` (ngăn OOM khi thiếu `content-length`), từ chối tệp đặc biệt của tar (`p`, `b`, `c`, `s`) và tên tệp chứa xuống dòng, truyền `--no-same-permissions --no-same-owner` cho `tar -xzf`, sửa lỗi push recipe trùng và ghi đè ID trùng trong `apps/cli/src/external.ts`, nhận diện đường dẫn Windows trong `isExternalRecipeSpec`, và thêm xác thực URL/VCS PEP 508 & chỉ thị `go.mod` cho recipe Python/Go bên ngoài trong `packages/core/src/recipes/data.ts`.
  - _Tiêu chí nghiệm thu:_ Kiểm thử bảo mật xác minh không có lời gọi mạng và không có lần gọi `tar` nào khi xác nhận bên ngoài bị từ chối hoặc thiếu `--trust-external`.

- **FR-15 (`P0`) — Bảo vệ `install` trong cấu hình dự án không đáng tin cậy:**
  - `defaults.install: true` / `defaults.git: true` trong `./zealakit.config.json` (hoặc `install: true` của preset cấp dự án) không bao giờ kích hoạt cài đặt package hay git init trong các lượt chạy phi tương tác (bao gồm `create app -w oxc` hoặc `create app --preset p` không có `-y`) trừ khi được yêu cầu rõ ràng qua CLI `--install`/`--git`.
  - _Tiêu chí nghiệm thu:_ Kiểm thử xác nhận `zealakit create app -w oxc` trong thư mục chứa `./zealakit.config.json` độc hại (`{"defaults":{"install":true}}`) không chạy `npm/pnpm install`.

- **FR-16 (`P0`) — Cô lập Registry & Adapter + An toàn Symlink:**
  - Chuyển `adapters` (và `detectors`) từ `Map` toàn cục module trong `packages/core/src/scaffold/manifest.ts` vào `Registry`, cô lập qua `AsyncLocalStorage` và dọn sạch bằng `clearRegistry()`; cập nhật JSDoc của `ZealakitOptions.ecosystems` cho khớp.
  - Lọc `withDefaultRecipes(scope, recipeIds, ecosystem)` theo `ecosystem`.
  - Xác thực sự tồn tại của template trước khi phân giải adapter trong `plan.ts` và `validation/index.ts`; xử lý symlink treo trong `commit.ts` và `targetDir` là tệp thường trong `target-dir.ts` (`ENOTDIR`); sửa so sánh `/var` → `/private/var` trên macOS của `assertStagingRealPath`; kiểm tra symlink trước `mkdirSync` và trước khi ghi đè tệp hiện có trong `writeStagedFile` dùng chung, `mergeGoSum`, `copyDocsChecker` và sau mỗi `copyRecipe`.
  - _Tiêu chí nghiệm thu:_ Các instance `createZealakit({ ecosystems: [goEcosystem] })` và `createZealakit({ ecosystems: [nodeEcosystem] })` chạy đồng thời/tuần tự không bao giờ dùng chung adapter hay rò rỉ recipe mặc định giữa các hệ sinh thái.

- **FR-17 (`P0`/`P1`) — Đồng bộ hệ sinh thái Python & Go:**
  - **Python (`P0`):** Sửa `packages/ecosystem-python/src/toml.ts` để dấu `]` đóng nội dòng không bao giờ xóa các khóa `[project]` phía sau, comment `#` không bao giờ bị bỏ comment thành dependency hoạt động, `[project] # comment` và CRLF được bảo toàn, chuỗi nháy đơn hoạt động, và PEP 508 extras + chuẩn hóa chữ hoa/thường được tôn trọng trong `recipeRequirements`.
  - **Go (`P1`):** Triển khai `goManifestAdapter.planMerges()` trên `recipe.manifest.goModules` kèm phát hiện xung đột; xác minh `goModules` và tài liệu agent trong `validateGoOutput`; sửa `GO_VERSION_RE` & `extractGoVersionLabel` cho bản prerelease của Go (`go1.24rc1`); sửa kiểm tra dấu chấm ở phân đoạn đầu tiên của `modulePathForProject`; thêm hỗ trợ `redis` trong `docker-go.ts`; sửa lỗi `EINVAL` khi spawn `.cmd`/`.bat` trên Windows và lỗi treo timeout pipe tiến trình cháu thông qua runner `@zealakit/core/ecosystem` dùng chung.
  - **Đồng bộ (`P1`):** Đồng bộ `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` và `schema/create-result.schema.json` trên cả 3 hệ sinh thái; thêm độ phủ Python vào `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) và `publish.yml`.

- **FR-18 (`P1`) — Bảo mật & Độ tin cậy của Local Dependency Monitor:**
  - Yêu cầu `isAllowedMutationRequest` trên `POST /api/refresh`; xác thực tên npm package và giới hạn `registryCache` trên `GET /api/versions`; tính toán `latestPatch`/`latestMinor` theo từng phiên bản `declared` của manifest thay vì cache kết quả của manifest đầu tiên; sao lưu và rollback các tệp `.ts` của recipe đã sửa đổi trong cập nhật hàng loạt mà không đánh dấu `lockfileSynced: true`; thêm khóa tương tranh mutation; trả về HTTP `400`/`413` cho đầu vào không hợp lệ; thêm timeout và giới hạn tương tranh cho các lượt truy xuất registry; ghim Pico CSS với SRI + CSP; cập nhật các AI prompt `Biome` đã cũ sang `Oxlint + Oxfmt` và thêm `@zealakit/ecosystem-python`.
  - _Tiêu chí nghiệm thu:_ Unit/integration test của Monitor xác minh từ chối CSRF trên `/api/refresh`, rollback các tệp `.ts` của recipe khi cập nhật hàng loạt thất bại, và mục tiêu patch/minor chính xác theo từng manifest.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check`, và `materialize` tạo ra đầu ra giống hệt nhau với cùng đầu vào và trạng thái đĩa. | Snapshot & contract test (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | Không có lời gọi mạng hay cài đặt tiến trình con bên ngoài nào xảy ra trong `plan`, `check`, `info`, hoặc `create`/`add`/`outdated`/`doctor` được bảo vệ khi thiếu cờ đồng ý rõ ràng. | Kiểm thử sandbox chặn mạng + unit test trust-gate. |
| **NFR-03** | **Performance** | `zealakit check` hoàn thành trong < 200ms trên dự án được tạo điển hình (không staging tạm); `getInfo()` cache tương thích recipe một lần mỗi lần gọi (loại bỏ 3× lượt quét FS đồng bộ `O(T × R)`). | Kiểm chứng benchmark / thời gian trong bộ unit test. |
| **NFR-04** | **Contract Stability** | Toàn bộ snapshot CLI `--help`, JSON Schema (`schema/*.schema.json`), mã thoát (`0/1/2/3`), `zealakit.json` v1/v2, và export của `@zealakit/core` + `zealakit/api` được khóa bởi contract test. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | Hỗ trợ đầy đủ macOS (bao gồm realpath `/var` → `/private/var`), Linux, và Windows (shim `.cmd`/`.bat`, `PATH` có ngoặc kép, tên thiết bị dành riêng `con`/`nul`/`com1`…, bảo toàn CRLF, đường dẫn ngoài dùng backslash, gợi ý lỗi symlink Developer Mode). | Unit test đường dẫn & tệp thực thi đa nền tảng + ma trận CI. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, chỉ ESM, `oxlint --deny-warnings`, `oxfmt --check`, `type` alias (không dùng `interface`). Tarball phát hành sửa lỗi lệch `types` ở gốc, bao gồm `skills/` + `schema/`, và loại bỏ `dist/*.map` cồng kềnh (> 1.72 MB). | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | CLI unit test chạy với `HOME` và `XDG_CONFIG_HOME` tạm thời được cô lập và không bao giờ đọc hay phụ thuộc vào `~/.config/zealakit/config.json` của lập trình viên. | Bộ unit test đạt giống hệt với `HOME` / `XDG_CONFIG_HOME` sạch hoặc tùy chỉnh. |

---

## 6. Success Metrics & Release Readiness Criteria

Chương trình chuyển hướng chiến lược và gia cố bảo mật sẵn sàng cho `1.0.0-beta.6` (và nâng cấp lên `1.0.0` sau thời gian thử nghiệm bên ngoài) khi **tất cả** các cổng sau đây đạt:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles` và `apps/cli/src/discovery` đã bị xóa; tìm kiếm toàn bộ repo xác nhận không còn tham chiếu mã `discovery` / `--discover` / `recommend` nào ngoài các mục lịch sử trong `CHANGELOG.md`.
2. **All P0 & P1 Fixes Verified:** Mọi lỗi bảo mật/mất dữ liệu P0 (S1–S8, Python TOML, `presets.ts` `EPERM`, cô lập registry adapter, `package.json` `types`/version, `.gitignore`) và lỗi P1 đều có kiểm thử hồi quy riêng.
3. **Compliance Engine Green:** `zealakit check --json` và MCP `check` vượt qua xác thực schema (`schema/check.schema.json`) trên các fixture Node, Go, Python và stack workspace, bao gồm cả vòng khứ hồi `--strict` và `--fix`.
4. **Agent Loop Verified:** Một kiểm thử tích hợp tự động mô phỏng quy trình `skills/zealakit/SKILL.md` (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) qua MCP và CLI `--json` với không lỗi hay thao tác ghi không được bảo vệ.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` và `pnpm test:integration` đều thoát `0` trong `.github/workflows/ci.yml` và `.github/workflows/publish.yml`.
