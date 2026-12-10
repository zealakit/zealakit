# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Bộ công cụ khởi tạo dự án đa ngôn ngữ và giữ chuẩn kiến trúc gọn nhẹ cho AI agent & lập trình viên.**

Chọn một template, ghép đúng những phần cần thiết, bạn nhận được dự án độc lập có sẵn thư viện, script và quy tắc chuẩn trong repo — không chạy nền, không file cấu hình dư thừa và không xung đột với công cụ AI bạn đang dùng.

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

---

## Cài đặt

```bash
npm install --global zealakit@beta
```

Hoặc chạy trực tiếp không cần cài global:

```bash
npx zealakit@beta create
```

Yêu cầu **Node.js 22.12+** (xem [Cài đặt & sử dụng thủ công](#cài-đặt--sử-dụng-thủ-công) cho Nuxt, Go, Python và Rust).

---

## Bắt đầu nhanh

1. Cài global (`npm install --global zealakit@beta`) hoặc dùng `npx zealakit@beta`.
2. Nhắn cho AI assistant (Cursor, Claude Code, Zed, Codex, …) bằng ngôn ngữ tự nhiên:

> _"Dùng zealakit để tạo app với yêu cầu: \<yêu cầu của bạn\>"_

Ví dụ cụ thể (ứng dụng todo đơn giản):

> _"Dùng zealakit để tạo app với yêu cầu: làm một ứng dụng todo đơn giản có thêm, sửa, xóa công việc, lọc theo trạng thái hoàn thành và lưu trên trình duyệt."_

Thêm vài câu lệnh tự nhiên hay dùng (không cần cờ CLI):

- **Thêm tính năng sau này:** _"Dùng zealakit để thêm form validation, quản lý state hoặc Storybook vào project này."_
- **Làm feature gọn gàng:** _"Làm màn hình lọc đơn hàng theo đúng cấu trúc project và kiểm tra lại bằng zealakit."_

Xem [`docs/prompt-templates/vi.md`](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/vi.md) để lấy các mẫu prompt `Format` + `Example` copy-paste nhanh cho Web/Full-Stack, Python AI/Analytics, Rust/Tauri, làm tính năng mới, mở rộng project và kiểm tra kiến trúc (kèm quy tắc thực thi 2 tầng và xác nhận khi xung đột stack).

Muốn tự chạy CLI thủ công? Xem ngay [Cài đặt & sử dụng thủ công](#cài-đặt--sử-dụng-thủ-công).

---

## Làm việc với AI agents

Zealakit luôn gọn nhẹ và không xâm lấn: dùng `zealakit.json` theo từng repo kết hợp tự nhận diện monorepo (`pnpm-workspace.yaml`, `turbo.json`) và polyrepo — **không tạo `zealakit.workspace.json`**, **không chạy file-watcher daemon**, và **không chiếm quyền hay ghi đè** cấu hình của Cursor, Claude Code, Zed, Codex hay harness riêng.

### Cổng làm rõ 2 pha ("grill-me") & Đánh giá công nghệ

Khi yêu cầu chưa rõ phạm vi nghiệp vụ hoặc nền tảng kỹ thuật (kể cả khi chỉ nêu ý tưởng chung chung hoặc 1–2 từ khóa công nghệ rời rạc), AI agent sẽ làm rõ qua 2 pha trước khi scaffold:

1. **Pha A — Làm rõ nghiệp vụ & phạm vi (tối đa 2–3 câu dễ hiểu):** Mục tiêu, người dùng, luồng chính, nhu cầu lưu trữ/đối tượng (nội bộ/B2B hay B2C lượng lớn), bản demo hay production, và độ nhạy cảm dữ liệu. Tuyệt đối không mở đầu bằng thuật ngữ kiến trúc nặng nề.
2. **Pha B — Làm rõ kỹ thuật & vận hành:** Khi nghiệp vụ đã rõ, kiểm tra các ràng buộc còn thiếu (ngôn ngữ/ecosystem, nơi triển khai, quy mô team, tải dự kiến) và hỏi thêm 1–2 câu sát mức độ kỹ thuật của bạn thay vì tự đoán.
3. **Đánh giá Tech & Topology:** Trước khi chạy `zealakit create` / `--stack`, AI giải thích rõ lý do chọn kiến trúc—UI prototype (`vite-react`), all-in-one monolith (`next` / `astro-react-hybrid` / `nuxt`), hay FE riêng + Modular Monolith BE (`hono`/`nest`, Go, Python, Rust) theo `single`, `monorepo` hoặc `polyrepo`—kèm ranh giới module sẵn sàng tách microservices sau này (Zealakit không scaffold sẵn microservices) và mặc định linter Node là **`oxc`** (`oxlint` + `oxfmt`).

### Kết nối AI editor (chỉ làm 1 lần)

- **MCP (`zealakit mcp --root .`):** Khai báo trong `.cursor/mcp.json` hoặc `.mcp.json` (xem [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)) để mở đủ 16 tool (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`, cùng Lighthouse `list_tools`, `tool_guide`, `upgrade_tools`, `list_skills`, `add_skill`, `upgrade_skills`).
- **CLI + Skills:** Chạy `zealakit skill install` để cài `.agents/skills/zealakit/` (chỉ tạo symlink `.cursor -> .agents` khi chưa có `.cursor`).

### Dự án gọn nhẹ, kỹ năng mở rộng & công cụ ngoài

- **Gọn ngay từ đầu:** Mỗi project sinh ra có sẵn `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*` và ranh giới wrapper (`components/ui`, barrel `utils/index.ts` re-export `cn` + `common`, `lib/apis`) — khởi tạo sạch không có code mẫu thừa `feature-a`/`feature-b`/`overview`, kèm quy tắc hằng số `as const`, tách file ~200–250 dòng và hướng phụ thuộc rõ ràng trong `project-structure`. Template web hiển thị sẵn giao diện khởi động ngay khi chạy, `.env` được tự động tạo từ `.env.example` nếu chưa có (vẫn giữ `.env` trong `.gitignore`), và cấu hình SQLite dev (`drizzle`, `prisma`, `sqlalchemy`) tự fallback về `data/app.db` kèm tự tạo thư mục `data/`.
- **Progressive Skills (chỉ cài khi hệ thống lớn lên):** Thêm `design-patterns` hoặc `system-design` (`SKILL.md` + `reference.md`) khi dự án cần nâng cấp/refactor:
  - **Tầng A (mặc định nền tảng):** Luôn áp dụng khi đúng vai trò — `Singleton` (DB pool, Redis, HTTP/fetcher, config, logger, DI service), `Adapter`/`Facade`, `Repository`/`Mapper`, `Strategy`/`Factory`.
  - **Tầng B (cổng đánh giá tải, ROI & thước đo system):** Chủ động từ chối pattern/hạ tầng phân tán nặng cho app B2B tải thấp; `system-design` bổ sung **Thước đo đánh giá dựng system** 6 tiêu chí (chặn nếu tiêu chí nào `<= 2` trước khi scaffold) và gắn `[Unverified — confirm with user]` cho giả định chưa xác minh.
- **Danh mục công cụ ngoài (Lighthouse):** Kết nối các công cụ tuyển chọn (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, và `dify` cho LLMOps trực quan khi team vận hành cần UI thay vì pipeline code thuần `py-ai-rag` / `py-ai-agent`) qua `zealakit tools list|guide|upgrade` với cache TTL theo lệnh gọi (`3`/`7`/`30` ngày, mặc định `7`, chế độ `notify`/`auto`, fallback offline) — không bao giờ tự sửa `~/.claude` hay cấu hình harness khác.
- **Template Python Analytics & AI:** Scaffold code-first gọn nhẹ (`py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`) tách rõ ranh giới module, kèm `.env.example`, `pyproject.toml` và smoke test — không nhồi sẵn Airflow/Ray/Kubernetes nặng nề.
- **Template Rust & Tauri v2 desktop shell:** 5 template gọn nhẹ (`rust-file-io`, `rust-cli-worker`, `rust-service`, `rust-wasm-core`, `rust-desktop`) theo chuẩn Rust tự nhiên (`snake_case` `.rs`, `UpperCamelCase` type/enum/trait, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`) và skill `structure` / `desktop-structure` rõ ràng. Để gắn desktop cho web app có sẵn mà không nhân bản code UI, chạy `zealakit add tauri-shell` (gắn `src-tauri/` + `src/lib/desktop-bridge.ts` có fallback trình duyệt `isDesktopRuntime()`).
- **Báo cáo súc tích tiết kiệm token:** Sau khi xong việc, AI dùng định dạng gọn `Changed:` / `Verified:` / `Notes / Next:` nhưng giữ nguyên vẹn đường dẫn file, lệnh CLI, lỗi chẩn đoán và câu hỏi làm rõ.

```bash
zealakit check                  # kiểm tra layout, manifest, skills, ranh giới wrapper & barrel utils
zealakit doctor                 # kiểm tra toolchain + sức khỏe project + tóm tắt cache Lighthouse
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
```

---

## Cài đặt & sử dụng thủ công

### Yêu cầu

- **Node.js 22.12+** cho CLI. Riêng template Nuxt cần Node.js 22.22+.
- **Go 1.22+** nếu dùng các template Go (tùy chọn — các ngôn ngữ khác vẫn chạy bình thường khi không cài Go).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** nếu dùng các template Python (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`; tùy chọn với các ecosystem khác).
- **Rust (`rustup` / `cargo`)** nếu dùng các template Rust (`rust-file-io`, `rust-cli-worker`, `rust-service`, `rust-wasm-core`, `rust-desktop`) và `tauri-shell` (tùy chọn với các ecosystem khác).

### Chế độ interactive, non-interactive & dry-run

```bash
# Chế độ interactive
zealakit create

# Non-interactive với template & recipe tường minh
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Xem trước toàn bộ kế hoạch mà không ghi file
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- Không truyền `-w` / `-y`, CLI sẽ dẫn bạn qua từng bước prompt interactive.
- Dùng `-y` cần có tên project và sẽ bỏ qua các bước xác nhận.
- Luôn gọi rõ `create` (`zealakit create <name> …`); cú pháp cũ `zealakit <name>` và các lệnh `preset` đã được gỡ bỏ.

### Các tùy chọn opt-in chặt chẽ

- **UI kit (`Select UI kit:`):** mặc định là **`No UI kit`**. Chọn **`Zealakit Headless (beta)`** (`zealakit-headless-kit` — bản beta chưa chính thức, có thể tiếp tục điều chỉnh) sẽ hiện bước chọn CSS có điều kiện (`Tailwind CSS`, `UnoCSS`, `Sass`, hoặc `No CSS library` mặc định) và tạo các wrapper `cva` + `cn` theo CSS cho control HTML thuần (`button`, `input`, `checkbox`, `radio-group`) cùng primitive `@zealakit/*` (`calendar` tách riêng `date-picker`/`time-picker`/`datetime-picker` qua `@zealakit/chrono-picker-*`, `notice` độc lập, `select` tách riêng `native-select`).
- **Dev Tools multiselect (`Select dev tools:`):** tùy chọn **Storybook** (`storybook`) và **CSS Doctor** (`zealakit-css-doctor`, cài vào `devDependencies`) — mặc định rỗng (`[]`).
- **`lodash` tùy chọn:** không bao giờ tự chèn; chọn qua `-w lodash` hoặc `zealakit add lodash` để tạo helper độc lập thư viện tại `utils/common.ts` và re-export qua `utils/index.ts`.
- **Template tinh gọn:** đã gỡ bỏ hoàn toàn boilerplate `feature-shell` và tính năng `preset` cũ.

### Sau khi scaffold

```text
my-app/
├─ src/
├─ .agents/          # Skills & rules cho coding agent
├─ AGENTS.md
├─ CLAUDE.md
├─ package.json
└─ …
```

Zealakit chỉ tham gia lúc tạo và bảo trì cấu trúc. Project sinh ra hoàn toàn độc lập — không có runtime dependency vào Zealakit và dùng thoải mái với `npm`, `pnpm`, `yarn`, `bun`, `go`, `uv` hoặc `cargo`:

```bash
cd my-app
npm install && npm run dev
# hoặc: pnpm install && pnpm dev
# hoặc: yarn && yarn dev
# hoặc: bun install && bun run dev
```

Các lệnh bảo trì project hằng ngày:

```bash
zealakit add zustand tanstack-query --dry-run   # xem trước diff khi thêm recipe
zealakit add zustand tanstack-query             # áp dụng recipe an toàn
zealakit check                                  # kiểm tra layout, skills & luật wrapper
zealakit doctor                                 # kiểm tra toolchain & sức khỏe project
zealakit outdated                               # so sánh dependency range với kit hiện tại
zealakit info --json --template vite-react      # tra cứu metadata từ registry
```

---

## Các lệnh CLI

```text
zealakit create [project-name] [options]
```

| Tùy chọn                     | Mô tả                                                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | Tự chọn base template (mặc định: `vite-react`)                                                                                                       |
| `-w, --with <recipes>`       | Danh sách recipe ID cách nhau bằng dấu phẩy (vd: `oxc,zustand`)                                                                                      |
| `-y, --yes`                  | Chạy non-interactive; từ chối thư mục đích chưa rỗng (cần có tên project)                                                                            |
| `--force`                    | Ghi đè thư mục đích chưa rỗng mà không hỏi lại                                                                                                       |
| `--pm <manager>`             | `npm`, `pnpm`, `yarn` hoặc `bun` cho bước install và hướng dẫn tiếp theo (mặc định: tự nhận diện)                                                    |
| `--install` / `--no-install` | Tự cài dependencies sau khi tạo (`go mod tidy` / `uv sync`). Hỏi khi chạy interactive; tắt khi có `-y`                                               |
| `--git` / `--no-git`         | Chạy `git init` và commit khởi tạo. Hỏi khi chạy interactive; tắt khi có `-y`                                                                        |
| `--no-manifest`              | Không tạo file `zealakit.json` trong project                                                                                                         |
| `--config <file>`            | Đọc `defaults` từ một file config JSON chỉ định                                                                                                      |
| `--stack <members>`          | Topology multi-app (vd: `web=next,api=hono`)                                                                                                         |
| `--mode <mode>`              | Topology multi-app cho `--stack`: `monorepo` (mặc định, Node workspace) hoặc `polyrepo` (các sibling repo đa ecosystem)                              |
| `--trust-external`           | Tin cậy và tải external recipe dạng path/`github:` ở chế độ non-interactive                                                                          |
| `--json`                     | Chỉ dùng ở chế độ non-interactive (cần `-y`, `-w`, `--dry-run` hoặc `--stack`): in 1 JSON kết quả hoặc `{ ok: false, error }` ra stdout, stderr rỗng |
| `--dry-run`                  | Xem trước kế hoạch mà không ghi file                                                                                                                 |
| `-h, --help`                 | Hiện trợ giúp                                                                                                                                        |
| `-V, --version`              | Hiện phiên bản                                                                                                                                       |

### `zealakit check`

Kiểm tra tuân thủ cấu trúc, manifest, dependencies, `.env`, wrapper/barrel và AI-agent skills/docs đối chiếu với `zealakit.json` (mặc định chạy offline):

```bash
zealakit check                  # kiểm tra cấu trúc & các rule tuân thủ
zealakit check --strict         # nâng các cảnh báo (vd: agent docs tùy chọn) thành lỗi
zealakit check --fix            # sửa các lỗi an toàn: link .cursor, mục agent-entry, skills (cần git tree sạch hoặc --force)
zealakit check --json           # output có cấu trúc (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Trả về exit code `0` khi đạt chuẩn (không có error, hoặc không có warning nếu bật `--strict`) và `3` khi có lỗi tuân thủ hoặc thiếu `zealakit.json`. Hỗ trợ kiểm tra toàn bộ thành viên stack workspace hoặc `--app <name>`.

### `zealakit skill install`

Cài bộ skill coding-agent đi kèm của Zealakit (`skills/zealakit/SKILL.md` và `reference.md`) vào `.agents/skills/zealakit/` (kèm symlink `.cursor -> .agents`) để AI agent theo đúng quy trình version-check → clarify & inspect → plan → create/add → check:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # xem progressive skills (design-patterns, system-design: SKILL.md + reference.md)
zealakit skill add design-patterns                   # cài skill hai tầng mở rộng mà không đụng file harness khác
zealakit skill upgrade --policy notify               # kiểm tra/nâng cấp skill do Zealakit quản lý
```

### `zealakit tools` (Danh mục công cụ ngoài)

Tra cứu các công cụ phát triển được tuyển chọn (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) và theo dõi bản phát hành với cache TTL cục bộ (`3`/`7`/`30` ngày, mặc định `7`) kèm chế độ fallback khi offline (không bao giờ tự cài đè cấu hình harness của bạn):

```bash
zealakit tools list
zealakit tools guide open-code-review
zealakit tools upgrade --ttl 7 --policy notify       # hoặc --offline / --force
```

### `zealakit add`

Thêm recipe vào một project đã tạo trước đó (cần có `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # xem diff trước rồi xác nhận
zealakit add vitest --dry-run                # chỉ xem trước
zealakit add github-actions -y --json        # non-interactive, chuẩn JSON
```

`add` tái sinh project bằng kit đang cài ở hai trạng thái (chưa có và có recipe mới) rồi chỉ áp dụng phần chênh lệch — nên một project chưa chỉnh sửa sẽ ra kết quả giống hệt `create -w <tất cả recipe>`. Dependencies và scripts được merge vào manifest (`package.json`, `go.mod`, `pyproject.toml` hoặc `Cargo.toml`); tài liệu agent được chèn thêm mục tương ứng. Các file bạn đã tự sửa **không bao giờ bị ghi đè âm thầm**: chúng được liệt kê là conflict kèm patch để bạn tự ghép (hoặc truyền `--overwrite-files`; bản gốc sẽ được backup và khôi phục nếu có lỗi). Lệnh sẽ từ chối chạy trên git tree đang dirty trừ khi truyền `--force`. Tùy chọn: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### External recipes, stacks, MCP & Programmatic API

- **External recipes** — `-w ./my-recipe` hoặc `-w github:owner/repo/path#ref`; chỉ chứa dữ liệu, luôn hỏi xác nhận (`--trust-external` khi non-interactive) trước khi tải mạng hay giải nén. Xem [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md); tạo mới với `zealakit recipe init|validate`.
- **Stacks** — một lệnh, hai kiểu kiến trúc qua `--mode <monorepo|polyrepo>`:
  - `monorepo` (mặc định): `zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y` tạo thư mục riêng `shop/` chứa `apps/web`, `apps/api` (mỗi app là một project Zealakit đầy đủ), `packages/contracts`, `pnpm-workspace.yaml` (mặc định dùng `pnpm`, không tạo `package-lock.json`) và root `zealakit.json` `schemaVersion: 2` (kèm các script workspace `dev`, `build`, `typecheck`, `lint`, `test` ở root để `pnpm dev` chạy song song toàn bộ app). Thêm recipe vào từng app với `zealakit add <recipe> --app web`; `check`, `doctor`, `outdated` quét toàn bộ app. Chỉ hỗ trợ template Node.
  - `polyrepo`: `zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` tạo các repo độc lập ngang hàng (`shop-web/`, `shop-api/`), hỗ trợ kết hợp Node, Go và Python, khởi tạo Git riêng cho từng repo (bỏ qua bằng `--no-git`), tạo sẵn `contracts/` (`README.md` + `openapi.yaml` ở server/hybrid), và chạy `zealakit add|check|doctor|outdated` tự nhiên trong từng repo.
- **MCP** — `zealakit mcp --root <dir>` cung cấp 16 tool (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`, `list_tools`, `tool_guide`, `upgrade_tools`, `list_skills`, `add_skill`, `upgrade_skills`) có bước xác nhận an toàn. Xem [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md).
- **Programmatic API** — `import { createZealakit } from "zealakit/api"`; xem [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md).

### `zealakit outdated`

So sánh version range của các dependency trong project với phiên bản mà kit hiện tại sẽ sinh ra (`package | project | kit | source | status`, hoặc `--json`), đồng thời báo khi project được tạo từ bản kit cũ hơn. Chỉ báo cáo — không bao giờ sửa file của bạn. Truyền `--trust-external` nếu project có tham chiếu tới external recipe `github:` chưa cache.

### `zealakit doctor`

Chạy `zealakit doctor` ở bất kỳ đâu để kiểm tra toolchain Node/Go/Python (`uv`); chạy bên trong project đã scaffold (hoặc truyền `--cwd`) để đính kèm thêm `diagnostics[]` tuân thủ và kiểm tra `zealakit.json`, symlink `.cursor → .agents`, file recipe còn thiếu, `.env` so với `.env.example` và dependencies đã cài. Lỗi trả về exit code `3`; cảnh báo thì không.

### Tra cứu metadata (`zealakit info`)

`zealakit info` in ra danh sách templates, recipes, ecosystems, categories và các luật tương thích từ registry. `--json` trả về một envelope có version (`schemaVersion: 5`, `command: "info"`, `filters`, `data`) cho UI ngoài và AI agent.

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe oxc
zealakit info --json --category orm
```

Các bộ lọc kết hợp theo logic AND; giá trị không hợp lệ trả về exit code `2` (`{ "ok": false, "error": { "code": "usage", "messages": [...] } }` ra stdout và stderr rỗng ở chế độ `--json`). Các bộ lọc tương tự cũng áp dụng cho bản tóm tắt dạng text.

**Quy tắc chung**

- Tên project theo chuẩn đặt tên npm (chữ thường, không khoảng trắng) và tránh các tên hệ thống Windows / module dành riêng.
- Thư mục đích chưa rỗng sẽ hỏi trước khi ghi đè; với `-y` sẽ từ chối trừ khi truyền `--force`.
- Recipe sai hoặc xung đột bị chặn **trước** khi ghi bất kỳ file nào.
- Quá trình tạo staging vào thư mục tạm, kiểm tra hợp lệ rồi mới commit — nếu lỗi sẽ không để lại thư mục dở dang.
- `--dry-run` chạy đúng toàn bộ bước phân giải và kiểm tra như chạy thật (kể cả recipe mặc định và `dependsOn`), in bản xem trước rồi thoát với mã `0` nếu hợp lệ hoặc `3` nếu bị chặn.

---

## Cấu hình

### `zealakit.json`

Mỗi project sinh ra đều ghi lại nguồn gốc cấu hình (`kitVersion`, `template`, danh sách `recipes` đã phân giải, `requestedRecipes`, `createdAt`). Schema đi kèm sẵn trong gói (`schema/zealakit.schema.json`) và file `zealakit.json` trỏ `$schema` tới `./node_modules/zealakit/schema/zealakit.schema.json` để validate offline ngay trong editor. Tắt tạo file này bằng `--no-manifest`.

Lỗi ở bước install hoặc git không bao giờ làm hỏng scaffold: project đã nằm nguyên trên đĩa, CLI chỉ in cảnh báo và giữ exit code `0`.

### Config defaults

File cấu hình nằm ở `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR` ghi đè thư mục này), `./zealakit.config.json`, và file truyền qua `--config <file>`; lớp sau ghi đè lớp trước. File `./zealakit.config.json` chạy không giám sát không bao giờ tự kích hoạt `install` hay `git` âm thầm trừ khi bạn truyền `--install`/`--git` hoặc `--config` tường minh:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

Giao diện CLI, output JSON và `zealakit.json` được khóa bằng contract test và JSON Schema trong `schema/` — xem [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Templates

| ID                   | Loại       | Stack                                 | Lệnh chạy dev                                        |
| -------------------- | ---------- | ------------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript             | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript               | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS         | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript    | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM     | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript       | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                     | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                   | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                     | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)                  | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                     | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)         | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff          | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)            | `uv run python -m app.main`                          |
| `py-analytics`       | Infra      | Python ETL / analytics pipeline (uv)  | `uv run python -m app.main`                          |
| `py-ai-rag`          | Server     | Python AI / RAG workflow (uv)         | `uv run python -m app.main`                          |
| `py-ai-agent`        | Server     | Python AI agent & tool-use (uv)       | `uv run python -m app.main`                          |
| `py-ml-inference`    | Server     | Python tabular / batch inference (uv) | `uv run python -m app.main`                          |
| `rust-file-io`       | Infra      | Rust streaming file / binary I/O      | `cargo test`                                         |
| `rust-cli-worker`    | Infra      | Rust CLI & worker cục bộ              | `cargo run`                                          |
| `rust-service`       | Server     | Rust HTTP / realtime service          | `cargo run`                                          |
| `rust-wasm-core`     | Infra      | Rust WebAssembly & core đa mục tiêu   | `cargo test`                                         |
| `rust-desktop`       | Client     | Rust Tauri v2 + React/Vite desktop    | `cargo test --manifest-path src-tauri/Cargo.toml`    |

Mọi project Node đều có sẵn TypeScript, path alias và tài liệu agent (`.agents/`, `AGENTS.md`, `CLAUDE.md`, kèm bộ skill `solid` và `clean-architecture` đã đồng bộ cùng hướng dẫn template không khóa cứng phiên bản, giữ nguyên cấu trúc DDD). Các template Go có sẵn agent docs và Makefile; template Python có sẵn `uv`, `pytest`, `ruff` và agent docs (`fastapi-api` dùng DDD, các template pipeline/AI/worker dùng skill `structure` 5 phần); template Rust có sẵn `Cargo.toml`, chuẩn Rust tự nhiên và skill `structure` / `desktop-structure` 5 phần.

---

## Recipes

Chọn **tối đa một** recipe cho mỗi nhóm exclusive (linter, state, UI kit, HTTP client, ORM, …).

Ngoại lệ:

- **`storybook`**, **`zealakit-css-doctor`**, **`lodash`**, **`tauri-shell`**, **`zealakit-*`**, **`vitest`**, **`tanstack-query`**, **`docker`**, **`docker-go`**, **`docker-python`**, **`docker-rust`**, **`goose`**, **`redis`**, **`alembic`**, **`postgres-python`** — không độc quyền; có thể kết hợp với bất kỳ recipe tương thích nào (`tanstack-query` dùng chung được với Ky/Axios)
- **`client-shared-pieces`** — tự động thêm trên Vite, Astro, Next và Nuxt

| Recipe                            | Nhóm              | Templates                                                                   | Bổ sung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------- | ----------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter            | Mọi template Node                                                           | Oxlint + Oxfmt (linter mặc định / khuyên dùng cho Node)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `biome`                           | Linter            | Mọi template Node                                                           | Script lint + format                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `eslint`                          | Linter            | Mọi template Node                                                           | Cấu hình ESLint flat config                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `zustand`                         | State             | Vite React, Astro, Next                                                     | Store mẫu Zustand                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `pinia`                           | State             | Vite Vue, Nuxt                                                              | Store mẫu Pinia                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `nanostores`                      | State             | Vite, Astro, Next, Nuxt                                                     | Store mẫu Nanostores                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `hookform-zod`                    | Forms             | Vite React, Astro, Next                                                     | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `vee-validate-zod`                | Forms             | Vite Vue, Nuxt                                                              | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `kyjs`                            | HTTP              | Vite, Astro, Next, Nuxt                                                     | Ky HTTP client                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `axios`                           | HTTP              | Vite, Astro, Next, Nuxt                                                     | Axios HTTP client                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `antd`                            | UI                | Vite React, Astro, Next                                                     | Cấu hình Ant Design                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `mui`                             | UI                | Vite React, Astro, Next                                                     | Cấu hình MUI                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `shadcn-ui`                       | UI                | Vite React, Astro, Next                                                     | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `shadcn-vue`                      | UI                | Vite Vue, Nuxt                                                              | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `nuxt-ui`                         | UI                | Vite Vue, Nuxt                                                              | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `storybook`                       | Docs / testing    | Vite, Astro, Next, Nuxt                                                     | Cấu hình + scripts Storybook (trong multiselect `Dev Tools` tùy chọn)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `docs`                            | Documentation     | Mọi template Node                                                           | Quy trình README chuẩn agent + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `docs-go`                         | Documentation     | Template Go                                                                 | Quy trình README chuẩn agent (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `docs-python`                     | Documentation     | Template Python                                                             | Quy trình README chuẩn agent (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `vitest`                          | Testing           | Vite, Astro, Next, Nuxt                                                     | Vitest + Testing Library, test mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tanstack-query`                  | Data fetching     | Vite React/Vue/Svelte, Next, Nuxt                                           | Query provider + hook mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `better-auth`                     | Auth              | Next, Nuxt, Hono, Astro hybrid                                              | Better Auth server + client + route handler                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `nest-auth`                       | Auth              | Nest                                                                        | Endpoint đăng nhập JWT + bearer-token guard                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `github-actions`                  | CI                | Mọi template Node                                                           | Workflow CI tự sinh theo các recipe bạn chọn                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docker`                          | Infrastructure    | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Multi-stage pnpm/Node Dockerfile + `.dockerignore` (chỉ thêm `compose.yaml` khi có ORM)                                                                                                                                                                                                                                                                                                                                                                                                  |
| `docker-rust`                     | Infrastructure    | `rust-service`, `rust-cli-worker`, `rust-file-io`, `rust-desktop` (sidecar) | Multi-stage Cargo `--release` Dockerfile + `.dockerignore` (distroless non-root; trừ `rust-wasm-core`)                                                                                                                                                                                                                                                                                                                                                                                   |
| `tauri-shell`                     | Infrastructure    | Node client & hybrid                                                        | Vỏ desktop Tauri v2 (`src-tauri/` + `src/lib/desktop-bridge.ts` có fallback trình duyệt + skill `desktop-structure`) gắn vào web app có sẵn                                                                                                                                                                                                                                                                                                                                              |
| `type-orm`                        | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Thiết lập TypeORM + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `mikro-orm`                       | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Thiết lập MikroORM + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `drizzle-orm`                     | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Drizzle + scripts drizzle-kit                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `prisma`                          | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Schema Prisma + scripts migrate                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `postgres`                        | Database          | Template Go                                                                 | `database/sql` + driver pgx                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `mysql`                           | Database          | Template Go                                                                 | `database/sql` + driver MySQL                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `mongodb`                         | Database          | Template Go                                                                 | Official MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `docker-go`                       | Infrastructure    | Template Go                                                                 | Multi-stage Go tĩnh + `.dockerignore` (chỉ thêm `compose.yaml` khi có DB hoặc Redis)                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sqlalchemy`                      | ORM               | FastAPI                                                                     | SQLAlchemy 2 + repository adapter (mặc định SQLite)                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `alembic`                         | Migrations        | FastAPI (cần `sqlalchemy`)                                                  | Cấu hình Alembic + migration đầu tiên                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `postgres-python`                 | Infrastructure    | Template Python                                                             | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `docker-python`                   | Infrastructure    | Template Python                                                             | Multi-stage `uv` Dockerfile + `.dockerignore` (chỉ thêm `compose.yaml` khi có `postgres-python`)                                                                                                                                                                                                                                                                                                                                                                                         |
| `github-actions-python`           | CI                | Template Python                                                             | Workflow `uv sync`, ruff, pytest                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `github-actions-go`               | CI                | Template Go                                                                 | Workflow `go vet` / `go test` / `go build`                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `goose`                           | Migrations        | Template Go (cần `postgres`/`mysql`)                                        | Embedded SQL migrations + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `sqlc`                            | ORM               | Template Go (cần `postgres`/`mysql`)                                        | `sqlc.yaml` + queries mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `redis`                           | Infrastructure    | Template Go                                                                 | go-redis client + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tailwindcss` / `unocss` / `sass` | CSS               | Node client & hybrid                                                        | Thư viện CSS / styling tùy chọn (hiện tự động sau headless UI kit hoặc chọn qua `-w`)                                                                                                                                                                                                                                                                                                                                                                                                    |
| `lodash`                          | Utils (opt-in)    | Node client, hybrid, server                                                 | Utility helpers độc lập thư viện tại `lib/utils/common.ts` (FE) hoặc `shared/utils/common.ts` (BE), re-export qua `utils/index.ts` (`check` kiểm tra import qua barrel `utils`)                                                                                                                                                                                                                                                                                                          |
| `zealakit-*` (16 recipe)          | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`)                                    | Các gói `@zealakit/*` tùy chọn: **`Zealakit Headless (beta)`** (`zealakit-headless-kit`, bản beta chưa chính thức — có thể thay đổi; 10 primitive headless + `ui-engine` + icon Lucide) ngay trong `Select UI kit:` (mặc định `No UI kit`), cùng đầy đủ 15 recipe lẻ qua `-w`/`add` (`overlay`, `notice`, `omniselect`, `disclosure`, `toggle`, `progress`, `treeview`, `pattern-input`, `chrono`, `datagrid`, `ui-engine`, `quill`, `pdf`, `media`, `css-doctor` vào `devDependencies`) |

Các recipe ORM đều theo hướng driver-agnostic (không khóa cứng DB driver). Sau khi scaffold, bạn chỉ cần cài DB driver phù hợp (`pg`, `mysql2`, …) rồi làm theo hướng dẫn trong `.agents/skills/<orm>/`.

**Lưu ý với Hybrid:** Dùng ORM trên Next, Nuxt, Astro hybrid chỉ nên áp dụng cho app **nhỏ** — không mạnh bằng một backend framework chuyên biệt. Với API production, ưu tiên tách backend riêng. CLI sẽ cảnh báo ở chế độ interactive và `--dry-run`.

### Ví dụ nhanh

```bash
# SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt: Oxc, Pinia, VeeValidate, Ky, Nuxt UI
zealakit create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js: shadcn/ui + Storybook
zealakit create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands: Oxc + shadcn/ui
zealakit create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid (SSR + ORM tùy chọn): Oxc + Drizzle
zealakit create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API: Drizzle
zealakit create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API: TypeORM
zealakit create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## FAQ

**Zealakit có tự cài dependencies không?**  
Mặc định là không. Ở chế độ interactive, CLI sẽ hỏi trước khi chạy install; còn với `-y` hoặc `--json` thì bỏ qua trừ khi bạn truyền `--install` tường minh.

**Có chọn cùng lúc hai linter / state library / UI kit được không?**  
Không — các category này là exclusive (chỉ chọn 1). Các nhóm không độc quyền gồm `Dev Tools` (`storybook`, `zealakit-css-doctor`), `utils` (`lodash`), các primitive `zealakit-*`, `vitest`, `tanstack-query` và nhóm hạ tầng (`docker`, …).

**Scaffold xong có chỉnh sửa code thoải mái không?**  
Thoải mái — cứ xem nó như một project bình thường do bạn tự tạo.

**Có hỗ trợ monorepo / polyrepo / multi-app không?**  
Có — dùng `--stack web=next,api=hono` (`--mode monorepo` mặc định tạo `apps/web`, `apps/api`, `packages/contracts` và root `zealakit.json` `schemaVersion: 2`; `--mode polyrepo` tạo các sibling repo độc lập `shop-web/`, `shop-api/` hỗ trợ kết hợp Node/Go/Python kèm boundary `contracts/`). Mỗi app bên trong vẫn là một project Zealakit độc lập.

---

## Exit codes

| Code | Ý nghĩa                                                   |
| ---- | --------------------------------------------------------- |
| `0`  | Thành công, hoặc người dùng hủy prompt interactive        |
| `1`  | Lỗi nội bộ bất ngờ                                        |
| `2`  | Dùng sai (flag lạ, giá trị không hợp lệ, recipe conflict) |
| `3`  | Lỗi validation, compatibility hoặc project check          |

Các exit code nằm trong stability contract — xem [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Giấy phép

[MIT](https://github.com/zealakit/zealakit/blob/main/LICENSE)

Mã nguồn: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
