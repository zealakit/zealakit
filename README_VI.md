# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit logo" />
</p>

**Công cụ scaffold project đa ecosystem theo kiểu ghép recipe.**

Chỉ cần chọn một template, ghép thêm đúng những recipe bạn cần, là có ngay một project sẵn sàng chạy — đầy đủ dependencies, scripts và tài liệu cho AI agent. Không bắt buộc cài CLI global.

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

> **Bắt đầu nhanh — chọn cách phù hợp với bạn:**
>
> - **Tạo cùng AI** — nhờ Cursor, Claude Code hoặc AI assistant tự lên kế hoạch, tạo và cập nhật project cho bạn. → [Làm việc với AI agents](#làm-việc-với-ai-agents)
> - **Tạo thủ công** — chạy `npx zealakit@beta create` rồi tự chọn template và tính năng theo từng bước. → [Bắt đầu nhanh](#bắt-đầu-nhanh) · [Các lệnh CLI](#các-lệnh-cli)

---

## Cài đặt

Không cần cài global — chạy thẳng CLI qua `npx`:

```bash
npx zealakit@beta create
```

Hoặc cài global nếu bạn hay dùng thường xuyên:

```bash
npm install --global zealakit@beta
```

CLI yêu cầu Node.js 22.12+ (xem mục [Yêu cầu](#yêu-cầu)).

---

## Vì sao nên dùng Zealakit?

Đa số starter ngoài kia hoặc quá sơ sài, hoặc nhồi sẵn cả đống thứ bạn chẳng đụng tới. Zealakit tách rõ hai lớp để bạn tự ghép:

1. **Template** — Vite + React, Vite + Vue, SvelteKit, Astro + React (client hoặc hybrid), Next.js, Nuxt, NestJS, Hono, Go API/worker, hoặc Python FastAPI/worker
2. **Recipes** — các lớp tính năng tùy chọn (Oxc, Biome, Zustand, shadcn/ui, Drizzle, SQLAlchemy, Alembic, Storybook, …)

Mỗi recipe sẽ tự thêm files, packages, scripts và agent docs (`AGENTS.md`, `.agents/skills/`) khi cần. Tạo xong, bạn có thể chạy `zealakit check` để rà lại layout, manifest, dependencies và agent scaffolding, hoặc chạy `zealakit skill install` để trang bị sẵn Zealakit skill cho coding agent. Project tạo ra hoàn toàn độc lập — bạn cứ dùng `npm`, `pnpm`, `yarn`, `bun`, `go` hay `uv` như bình thường.

---

## Yêu cầu

- **Node.js 22.12+** để chạy CLI. Riêng template Nuxt cần Node.js 22.22+.
- **Go 1.22+** cho các template Go (tùy chọn; workflow Node.js và Python không cần Go).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** cho các template Python (`fastapi-api`, `python-worker`; tùy chọn với các ecosystem khác).

---

## Bắt đầu nhanh

```bash
# Chạy chế độ interactive
npx zealakit@beta create

# Tạo nhanh từ một template cụ thể
npx zealakit@beta create --template next

# Kiểm tra cấu trúc và compliance của project Zealakit có sẵn
npx zealakit@beta check

# Cài bundled skill của Zealakit cho AI coding agent vào project
npx zealakit@beta skill install
```

Sau khi scaffold xong:

```bash
cd my-app
npm install
npm run dev
```

### Chạy non-interactive

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook -y
npx zealakit@beta create api -t nest -w oxc,drizzle-orm -y
```

### Preview trước (không ghi file)

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- Không truyền `-w` / `-y` thì CLI chạy chế độ interactive và hỏi từng bước.
- Dùng `-y` cần truyền kèm tên project và sẽ bỏ qua các prompt xác nhận.
- Luôn gọi rõ subcommand `create` (`npx zealakit@beta create <name> …`); cú pháp cũ `npx zealakit <name>` đã bị gỡ bỏ.

---

## Các lệnh CLI

```text
npx zealakit@beta create [project-name] [options]
```

| Option                       | Mô tả                                                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | Tự chọn base template (mặc định: `vite-react`)                                                                                                  |
| `-w, --with <recipes>`       | Danh sách recipe ID, cách nhau bằng dấu phẩy (vd. `oxc,zustand`)                                                                                |
| `-y, --yes`                  | Chạy non-interactive; báo lỗi nếu thư mục đích không rỗng (cần tên project)                                                                     |
| `--force`                    | Ghi đè thư mục đích không rỗng mà không hỏi lại                                                                                                 |
| `--pm <manager>`             | Chọn `npm`, `pnpm`, `yarn` hoặc `bun` khi cài packages và gợi ý bước tiếp theo (mặc định: tự detect)                                            |
| `--install` / `--no-install` | Cài dependencies ngay sau khi scaffold (`go mod tidy` / `uv sync`). Interactive sẽ hỏi; `-y` mặc định tắt                                       |
| `--git` / `--no-git`         | Chạy `git init` và tạo initial commit. Interactive sẽ hỏi; `-y` mặc định tắt                                                                    |
| `--no-manifest`              | Không tạo file `zealakit.json` trong project                                                                                                    |
| `--config <file>`            | Đọc `defaults` từ một file JSON config chỉ định                                                                                                 |
| `--stack <members>`          | Tạo multi-app stack (vd. `web=next,api=hono`)                                                                                                   |
| `--mode <mode>`              | Chọn topology cho `--stack`: `monorepo` (mặc định, Node workspace) hoặc `polyrepo` (các sibling repo độc lập, hỗ trợ đa ecosystem)              |
| `--trust-external`           | Cho phép tải và giải nén external recipe (path/`github:`) ở chế độ non-interactive                                                              |
| `--json`                     | Chỉ chạy non-interactive (cần `-y`, `-w`, `--dry-run` hoặc `--stack`): in đúng 1 JSON result hoặc `{ ok: false, error }` ra stdout, stderr rỗng |
| `--dry-run`                  | Preview plan mà không ghi bất kỳ file nào                                                                                                       |
| `-h, --help`                 | Xem hướng dẫn lệnh                                                                                                                              |
| `-V, --version`              | Xem version hiện tại                                                                                                                            |

### `zealakit check`

Rà soát xem cấu trúc project, manifest, dependencies, `.env` và docs/skills cho AI agent có khớp với `zealakit.json` hay không (mặc định chạy offline):

```bash
zealakit check                  # kiểm tra layout và compliance rules của project
zealakit check --strict         # coi mọi warning (vd. agent docs tùy chọn) là error
zealakit check --fix            # tự sửa symlink .cursor, agent-entry bị thiếu và skills (cần git tree sạch hoặc --force)
zealakit check --json           # xuất diagnostics dạng JSON (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Trả về exit code `0` khi đạt chuẩn (không có error; warning chỉ làm fail khi bật `--strict`) và `3` khi có lỗi compliance hoặc thiếu `zealakit.json`. Chạy được trên cả stack workspace hoặc lọc riêng từng app với `--app <name>`.

### `zealakit skill install`

Cài bundled coding-agent skill của Zealakit (`skills/zealakit/SKILL.md` và `reference.md`) vào `.agents/skills/zealakit/` (kèm symlink `.cursor -> .agents`) để AI agent chạy đúng workflow: pre-flight version check → inspect → plan → create/add → check & remediate:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
```

### `zealakit add`

Thêm recipes vào một project đã scaffold từ trước (yêu cầu có `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # xem diff trước rồi mới xác nhận
zealakit add vitest --dry-run                # chỉ preview, không sửa file
zealakit add github-actions -y --json        # chạy non-interactive, output JSON
```

Cách hoạt động khá gọn: `add` dùng kit hiện tại để dựng lại project ở bản trước và bản sau khi thêm recipes, rồi chỉ áp đúng phần diff vào project của bạn — nhờ vậy một project chưa chỉnh sửa sẽ cho ra kết quả y hệt lúc chạy `create -w <tất cả recipes>`. Dependencies và scripts được merge vào manifest (`package.json`, `go.mod` hoặc `pyproject.toml`), còn agent docs sẽ tự chèn thêm các entry mới. Những file bạn đã sửa tay **không bao giờ bị ghi đè âm thầm**: CLI sẽ liệt kê dưới dạng `conflict` kèm patch để bạn tự merge (hoặc truyền `--overwrite-files`; bản gốc luôn được backup và rollback nếu có lỗi). Lệnh cũng từ chối chạy trên git tree đang dirty trừ khi bạn truyền `--force`. Các option hỗ trợ: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### External recipes, stacks, MCP và API

- **External recipes** — dùng `-w ./my-recipe` hoặc `-w github:owner/repo/path#ref`; dạng data-only (không thực thi code), luôn hỏi xác nhận (hoặc cần `--trust-external` khi chạy non-interactive) trước khi fetch/extract. Xem thêm [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md) và tạo nhanh bằng `zealakit recipe init|validate`.
- **Stacks** — một lệnh tạo nhiều app, chọn giữa hai topology qua `--mode <monorepo|polyrepo>`:
  - `monorepo` (mặc định): `zealakit create shop --stack web=next,api=hono -w web:mui,api:biome -y` tạo `apps/web`, `apps/api` (mỗi app là một project Zealakit bình thường), `packages/contracts` và file root `zealakit.json` với `schemaVersion: 2`. Khi thêm recipe dùng `zealakit add <recipe> --app web`; `check`, `doctor`, `outdated` đều quét toàn bộ apps. Chỉ hỗ trợ Node templates.
  - `polyrepo`: `zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` tạo các sibling repo độc lập (`shop-web/`, `shop-api/`), hỗ trợ kết hợp tự do Node, Go và Python, tự init Git riêng cho từng repo (bỏ qua bằng `--no-git`), tạo sẵn `contracts/` (`README.md` + `openapi.yaml` ở repo server/hybrid), và chạy trực tiếp `zealakit add|check|doctor|outdated` bên trong từng repo.
- **MCP** — `zealakit mcp --root <dir>` mở 10 MCP tools (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`) kèm cơ chế xác nhận an toàn trước khi ghi file. Xem [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md).
- **Programmatic API** — dùng `import { createZealakit } from "zealakit/api"` để gọi trực tiếp từ code; xem [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md).

Cú pháp root cũ `zealakit [name] -t …` và subcommand `discovery` đã bị **gỡ bỏ**: hãy dùng `zealakit create`.

### `zealakit outdated`

So sánh dependency ranges trong project của bạn (từ template và recipes) với những gì phiên bản kit hiện tại sẽ tạo ra hôm nay (`package | project | kit | source | status`, có hỗ trợ `--json`), đồng thời báo nếu project được scaffold bằng bản kit cũ hơn. Lệnh chỉ xuất report và không bao giờ tự sửa file. Truyền thêm `--trust-external` nếu project có dùng external recipe `github:` chưa nằm trong cache.

### `zealakit doctor`

Chạy `zealakit doctor` ở bất kỳ đâu để kiểm tra toolchain Node/Go/Python (`uv`). Khi chạy bên trong một project Zealakit (hoặc truyền `--cwd`), lệnh sẽ gắn thêm `diagnostics[]` và kiểm tra `zealakit.json`, symlink `.cursor → .agents`, file recipe bị thiếu, đối chiếu `.env` với `.env.example`, và dependencies đã cài. Gặp error sẽ thoát với exit code `3`; warning thì không.

### Truy vấn metadata (`zealakit info`)

`zealakit info` liệt kê templates, recipes, ecosystems, categories và các compatibility rules từ registry. Thêm `--json` để lấy JSON envelope có version (`schemaVersion: 5`, `command: "info"`, `filters`, `data`) phục vụ UI ngoài hoặc AI agent.

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe biome
zealakit info --json --category orm
```

Các filter kết hợp theo logic AND; truyền giá trị không hợp lệ sẽ thoát với exit code `2` (trong mode `--json`, trả `{ "ok": false, "error": { "code": "usage", "messages": [...] } }` ra stdout và để stderr rỗng). Các filter này cũng áp dụng cho bản output thường.

Các template Python dùng [uv](https://docs.astral.sh/uv/) (`uv sync`, `uv run …`); `zealakit doctor` sẽ kiểm tra xem máy đã có `uv` chưa, và `--install` sẽ chạy `uv sync`.

Các lệnh khác: `zealakit check`, `zealakit add`, `zealakit skill install`, `zealakit recipe`, `zealakit info`, `zealakit doctor`, `zealakit outdated`, `zealakit mcp`.

**Quy tắc chung**

- Tên project tuân theo quy ước npm (chữ thường, không khoảng trắng) và tránh các tên module dành riêng của Windows hoặc từng ecosystem.
- Thư mục đích đã có sẵn file sẽ hỏi trước khi ghi đè; với `-y` sẽ bị từ chối trừ khi truyền `--force`.
- Recipe không hợp lệ hoặc conflict với nhau sẽ bị chặn **trước khi** ghi bất kỳ file nào.
- Quá trình scaffold luôn stage ra thư mục tạm, validate xong xuôi rồi mới commit — nếu lỗi giữa chừng sẽ không để lại một thư mục project dang dở.
- `--dry-run` chạy chung logic resolve và validate với lệnh thật (bao gồm default recipes và `dependsOn`), in preview rồi thoát `0` nếu sẵn sàng hoặc `3` nếu có blocker.
- Exit codes: `0` thành công hoặc hủy, `2` sai cú pháp/flag, `3` lỗi validation/compatibility/compliance, `1` lỗi nội bộ bất ngờ.

---

## Cấu hình

### `zealakit.json`

Mỗi project sinh ra đều lưu lại manifest `zealakit.json` (`kitVersion`, `template`, danh sách `recipes` đã resolve, `requestedRecipes`, `createdAt`). File schema đi kèm sẵn trong package (`schema/zealakit.schema.json`). Bạn có thể tắt bằng `--no-manifest`.

Nếu bước cài dependencies hoặc `git init` gặp lỗi, quá trình scaffold vẫn không bị fail: project đã nằm gọn trên ổ đĩa, CLI chỉ in warning và giữ exit code `0`.

### Cấu hình mặc định (Config defaults)

Config được đọc theo thứ tự `~/.config/zealakit/config.json` (đổi thư mục qua `$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, và file truyền qua `--config <file>` — file đứng sau sẽ override file trước. Để an toàn, `defaults` trong `./zealakit.config.json` không bao giờ tự chạy `install` hoặc `git` âm thầm nếu bạn không truyền `--install`/`--git` hoặc `--config` một cách tường minh:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

CLI surface, các JSON outputs và `zealakit.json` đều được bảo vệ bởi contract tests cùng JSON Schema trong `schema/` — xem thêm [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Templates

| ID                   | Loại       | Stack                              | Lệnh dev                                             |
| -------------------- | ---------- | ---------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript          | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript            | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS      | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM  | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript    | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                  | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                  | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)               | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                  | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)      | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff       | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)         | `uv run python -m app.main`                          |

Mọi project Node đều có sẵn TypeScript, path aliases và agent docs (`.agents/`, `AGENTS.md`, kèm hai skill `solid` và `clean-architecture` đã sync sẵn cùng template skills viết theo pattern & business logic, không khóa cứng version framework và giữ nguyên cấu trúc DDD). Các template Go đi kèm agent docs và Makefile; recipes cho Go hỗ trợ PostgreSQL (`database/sql` + pgx), MySQL (`database/sql` + go-sql-driver/mysql), MongoDB (Go Driver v2), Redis, `sqlc` và `goose`. Các template Python (`fastapi-api`, `python-worker`) dùng `uv`, `pytest`, `ruff`, chia sẵn các layer DDD và có đầy đủ agent docs.

---

## Recipes

Với mỗi exclusive category (linter, state, UI kit, HTTP client, ORM, …), bạn chỉ chọn **tối đa một** recipe.

Ngoại lệ:

- **`storybook`**, **`vitest`**, **`tanstack-query`**, **`docker`**, **`docker-go`**, **`goose`**, **`redis`**, **`alembic`**, **`postgres-python`**, **`docker-python`** — thuộc nhóm non-exclusive, kết hợp thoải mái với mọi recipe tương thích (`tanstack-query` dùng chung được với cả Ky/Axios)
- **`client-shared-pieces`** — tự động được thêm vào các template Vite, Astro, Next và Nuxt

| Recipe                            | Category          | Templates                                | Nội dung đi kèm                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------- | ----------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter            | Tất cả Node templates                    | Oxlint + Oxfmt (lint + format tốc độ cao)                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `biome`                           | Linter            | Tất cả Node templates                    | Scripts lint + format                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `eslint`                          | Linter            | Tất cả Node templates                    | ESLint flat config                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `zustand`                         | State             | Vite React, Astro, Next                  | Zustand store mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pinia`                           | State             | Vite Vue, Nuxt                           | Pinia store mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `nanostores`                      | State             | Vite, Astro, Next, Nuxt                  | Nanostores mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hookform-zod`                    | Forms             | Vite React, Astro, Next                  | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `vee-validate-zod`                | Forms             | Vite Vue, Nuxt                           | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `kyjs`                            | HTTP              | Vite, Astro, Next, Nuxt                  | Ky client                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `axios`                           | HTTP              | Vite, Astro, Next, Nuxt                  | Axios client                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `antd`                            | UI                | Vite React, Astro, Next                  | Cấu hình Ant Design                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `mui`                             | UI                | Vite React, Astro, Next                  | Cấu hình MUI                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `shadcn-ui`                       | UI                | Vite React, Astro, Next                  | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `shadcn-vue`                      | UI                | Vite Vue, Nuxt                           | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `nuxt-ui`                         | UI                | Vite Vue, Nuxt                           | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `storybook`                       | Docs / testing    | Vite, Astro, Next, Nuxt                  | Config + scripts Storybook (trong multiselect `Dev Tools` tùy chọn)                                                                                                                                                                                                                                                                                                                                                                                               |
| `docs`                            | Documentation     | Tất cả Node templates                    | README workflow cho agent + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docs-go`                         | Documentation     | Go templates                             | README workflow cho agent (skill `repo-docs`)                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs-python`                     | Documentation     | Python templates                         | README workflow cho agent (skill `repo-docs`)                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `vitest`                          | Testing           | Vite, Astro, Next, Nuxt                  | Vitest + Testing Library, kèm test mẫu                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tanstack-query`                  | Data fetching     | Vite React/Vue/Svelte, Next, Nuxt        | Query provider + hook mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `better-auth`                     | Auth              | Next, Nuxt, Hono, Astro hybrid           | Better Auth server + client + route handler                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `nest-auth`                       | Auth              | Nest                                     | Endpoint login JWT + bearer-token guard                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `github-actions`                  | CI                | Tất cả Node templates                    | CI workflow tự dựng theo các recipes bạn chọn                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docker`                          | Infrastructure    | Nest, Hono, Next, Nuxt                   | Dockerfile + compose (tự thêm service DB nếu có ORM)                                                                                                                                                                                                                                                                                                                                                                                                              |
| `type-orm`                        | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | TypeORM setup + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `mikro-orm`                       | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | MikroORM setup + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `drizzle-orm`                     | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | Drizzle + scripts `drizzle-kit`                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `prisma`                          | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | Prisma schema + scripts migrate                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `postgres`                        | Database          | Go templates                             | `database/sql` + pgx driver                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `mysql`                           | Database          | Go templates                             | `database/sql` + MySQL driver                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mongodb`                         | Database          | Go templates                             | Official MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docker-go`                       | Infrastructure    | Go templates                             | Dockerfile + compose (tự thêm service DB khi có DB recipe)                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sqlalchemy`                      | ORM               | FastAPI                                  | SQLAlchemy 2 + repository adapter (mặc định SQLite)                                                                                                                                                                                                                                                                                                                                                                                                               |
| `alembic`                         | Migrations        | FastAPI (cần `sqlalchemy`)               | Config Alembic + migration đầu tiên                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `postgres-python`                 | Infrastructure    | Python templates                         | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `docker-python`                   | Infrastructure    | Python templates                         | uv Dockerfile + compose (tự thêm DB khi có `postgres-python`)                                                                                                                                                                                                                                                                                                                                                                                                     |
| `github-actions-python`           | CI                | Python templates                         | Workflow `uv sync`, ruff, pytest                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `github-actions-go`               | CI                | Go templates                             | Workflow `go vet` / `go test` / `go build`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `goose`                           | Migrations        | Go templates (cần `postgres`/`mysql`)    | Embedded SQL migrations + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `sqlc`                            | ORM               | Go templates (cần `postgres`/`mysql`)    | `sqlc.yaml` + queries mẫu                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `redis`                           | Infrastructure    | Go templates                             | go-redis client + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tailwindcss` / `unocss` / `sass` | CSS               | Node client & hybrid                     | Thư viện CSS / styling tùy chọn (hiện tự động sau headless UI kit hoặc chọn qua `-w`)                                                                                                                                                                                                                                                                                                                                                                             |
| `lodash`                          | Utils (opt-in)    | Node client, hybrid, server              | Utility helpers độc lập thư viện tại `lib/utils/common.ts` (FE) hoặc `shared/utils/common.ts` (BE), re-export qua `utils/index.ts` (`check` kiểm tra import qua barrel `utils`)                                                                                                                                                                                                                                                                                   |
| `zealakit-*` (14 recipe)          | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | Các gói `@zealakit/*` tùy chọn: **`Zealakit Headless (beta)`** (`zealakit-headless-kit`, bản beta chưa chính thức — có thể thay đổi; 8 primitive headless + `ui-engine` + icon Lucide) ngay trong `Select UI kit:` (mặc định `No UI kit`), cùng đầy đủ 13 recipe lẻ qua `-w`/`add` (`overlay`, `notice`, `omniselect`, `disclosure`, `treeview`, `pattern-input`, `chrono`, `datagrid`, `ui-engine`, `quill`, `pdf`, `media`, `css-doctor` vào `devDependencies`) |

Các recipe ORM đều theo hướng driver-agnostic (không khóa cứng DB driver). Sau khi scaffold, bạn chỉ cần cài DB driver phù hợp (`pg`, `mysql2`, …) rồi làm theo hướng dẫn trong `.agents/skills/<orm>/`.

**Lưu ý với template hybrid:** Dùng ORM trực tiếp trên Next, Nuxt, Astro hybrid, v.v. chỉ nên áp dụng cho app **nhỏ** — không mạnh và tách bạch bằng backend framework chuyên dụng. Với API production, bạn nên chọn một backend framework riêng. CLI cũng sẽ nhắc lại điều này ở chế độ interactive và `--dry-run`.

### Ví dụ nhanh

```bash
# SPA: Oxc, Zustand, forms, Ky
npx zealakit@beta create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
npx zealakit@beta create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt: Oxc, Pinia, VeeValidate, Ky, Nuxt UI
npx zealakit@beta create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js: shadcn/ui + Storybook
npx zealakit@beta create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands: Oxc + shadcn/ui
npx zealakit@beta create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid (SSR + ORM tùy chọn): Oxc + Drizzle
npx zealakit@beta create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API: Drizzle
npx zealakit@beta create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API: TypeORM
npx zealakit@beta create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI: SQLAlchemy + Alembic
npx zealakit@beta create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## Sau khi scaffold

```text
my-app/
├─ src/
├─ .agents/          # Skills & rules cho coding agent
├─ AGENTS.md
├─ package.json
└─ …
```

Zealakit chỉ tham gia ở bước scaffold. Project sinh ra là một app hoàn toàn độc lập — không có runtime dependency vào Zealakit và không ép dùng package manager nào cả.

Cài dependencies và chạy thử bằng package manager bạn thích:

```bash
cd my-app
npm install && npm run dev
# hoặc: pnpm install && pnpm dev
# hoặc: yarn && yarn dev
# hoặc: bun install && bun run dev
```

---

## Làm việc với AI agents

Bạn không cần nhớ cờ CLI hay quy tắc thư mục — chỉ cần nói với AI assistant (Cursor, Claude Code, Zed, Codex, …) điều bạn muốn làm, các file hướng dẫn đi kèm của Zealakit sẽ giữ cho project gọn gàng đúng chuẩn.

### 1. Cứ nhắn cho AI bằng ngôn ngữ tự nhiên

- **Tạo app mới:**
  > _"Dùng zealakit để tạo app với yêu cầu: \<yêu cầu của bạn\>"_
- **Thêm tính năng sau này:**
  > _"Dùng zealakit để thêm form validation, quản lý state hoặc Storybook vào project này."_
- **Làm feature mới:**
  > _"Làm màn hình lọc đơn hàng theo đúng cấu trúc project và kiểm tra lại bằng zealakit."_

**AI sẽ tự xử lý thế nào:** AI sẽ phân tích yêu cầu của bạn, hỏi lại vài câu làm rõ trọng tâm (kiểu "grill-me") nếu có điểm nào còn mơ hồ hoặc thiếu trước khi quyết định, tự chọn đúng template, recipe và kiến trúc ở hậu trường thông qua CLI/MCP của Zealakit, rồi scaffold/cập nhật và kiểm tra tuân thủ — bạn không cần đọc tài liệu dài hay nhớ cờ CLI.

### 2. Kết nối AI editor (chỉ cần làm 1 lần)

- **MCP (Cursor, Claude Code, Zed, …):** thêm `zealakit mcp --root .` vào `.cursor/mcp.json` hoặc `.mcp.json` (xem [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)) để AI dùng đủ 10 tool có cấu trúc (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`).
- **CLI + Skills:** chạy `zealakit skill install` trong workspace để cài `.agents/skills/zealakit/` (và `.cursor -> .agents`) giúp AI biết cách dùng `zealakit info`, `--dry-run`, `add` và `check`.

### 3. Bên dưới hoạt động thế nào (cho dev & team)

- **Ngữ cảnh có sẵn:** mỗi project đi kèm `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*` và `.cursor -> .agents` — không có `feature-shell` dư thừa và đã gỡ bỏ `preset` cũ.
- **Mặc định opt-in sạch sẽ:** `Select UI kit:` mặc định là `No UI kit`; **`Zealakit Headless (beta)`** (bản beta chưa chính thức, có thể tiếp tục điều chỉnh) mở bước chọn CSS (`Tailwind CSS`, `UnoCSS`, `Sass`, hoặc `No CSS library`) với các wrapper `cva` + `cn` (`button`, `input`, `checkbox`, `radio-group` và primitive `@zealakit/*`). `Dev Tools` (`Storybook`, `CSS Doctor`) mặc định rỗng (`[]`).
- **Ranh giới wrapper rõ ràng:** UI đặt trong `components/ui`, helper dùng chung (`common.ts` từ `lodash` tùy chọn, `cn`, `api.ts`, `assert-never.ts`) import qua barrel `utils/index.ts` (không import file con hay `lodash` trực tiếp), còn gọi HTTP đi qua lớp `lib/apis` / fetcher.
- **Kiểm tra sau khi AI sửa code:**

```bash
zealakit check                  # kiểm tra layout, manifest, skills, luật wrapper/barrel
zealakit doctor                 # kiểm tra toolchain + sức khỏe project
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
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
