# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit logo" />
</p>

**Scaffold dự án đa ecosystem theo kiểu ghép recipe.**

Chọn template, thêm đúng những recipe cần dùng, nhận project sẵn sàng cài đặt — kèm dependencies, scripts và tài liệu cho AI agent. Không cần cài CLI global.

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

---

## Cài đặt

Không cần cài global — chạy CLI bằng `npx`:

```bash
npx zealakit@beta create
```

Hoặc cài global:

```bash
npm install --global zealakit@beta
```

CLI cần Node.js 22.12+ (xem [Yêu cầu](#yêu-cầu)).

---

## Vì sao dùng Zealakit?

Hầu hết starter hoặc quá trống, hoặc nhồi quá nhiều thứ không cần. Zealakit cho phép bạn ghép:

1. **Template** — Vite + React, Vite + Vue, SvelteKit, Astro + React (client hoặc hybrid), Next.js, Nuxt, NestJS, Hono, Go API/worker, hoặc Python FastAPI/worker
2. **Recipe** — lớp tùy chọn (Oxc, Biome, Zustand, shadcn/ui, Drizzle, SQLAlchemy, Alembic, Storybook, …)

Mỗi recipe mang theo file, package, script và hướng dẫn agent (`AGENTS.md`, `.agents/skills/`) khi có. Chạy `zealakit check` sau khi tạo để kiểm tra cấu trúc thư mục, manifest, dependency và tài liệu agent luôn đúng chuẩn, hoặc `zealakit skill install` để cài skill Zealakit cho coding agent. Kết quả là một project độc lập — dùng `npm`, `pnpm`, `yarn`, `bun`, `go` hoặc `uv`.

---

## Yêu cầu

- **Node.js 22.12+** cho CLI. Template Nuxt yêu cầu Node.js 22.22+.
- **Go 1.22+** cho template Go (tùy chọn; workflow Node.js và Python không cần Go).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** cho template Python (`fastapi-api`, `python-worker`; tùy chọn cho các hệ sinh thái khác).

---

## Bắt đầu nhanh

```bash
# Chế độ tương tác
npx zealakit@beta create

# Tạo từ một template cụ thể
npx zealakit@beta create --template next

# Kiểm tra tuân thủ cấu trúc project Zealakit
npx zealakit@beta check

# Cài skill Zealakit cho AI coding agent vào project
npx zealakit@beta skill install
```

Sau khi generate:

```bash
cd my-app
npm install
npm run dev
```

### Không tương tác

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook -y
npx zealakit@beta create api -t nest -w oxc,drizzle-orm -y
```

### Xem trước (không ghi file)

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- Không có `-w` / `-y` → CLI hỏi tương tác.
- `-y` bắt buộc có tên project và bỏ qua bước xác nhận.
- Luôn gọi rõ `create` (`npx zealakit@beta create <name> …`); dạng gốc `npx zealakit <name>` đã bị gỡ bỏ.

---

## Lệnh

```text
npx zealakit@beta create [tên-project] [options]
```

| Option                       | Mô tả                                                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | Tự chọn template gốc (mặc định: `vite-react`)                                                                                                   |
| `-w, --with <recipes>`       | Danh sách recipe, cách nhau bởi dấu phẩy (vd. `oxc,zustand`)                                                                                    |
| `-y, --yes`                  | Không hỏi; từ chối thư mục đích không rỗng (cần tên project)                                                                                    |
| `--force`                    | Ghi đè thư mục đích không rỗng mà không hỏi                                                                                                     |
| `--pm <manager>`             | `npm`, `pnpm`, `yarn` hoặc `bun` cho cài đặt và các bước tiếp theo (mặc định: tự phát hiện)                                                     |
| `--install` / `--no-install` | Cài dependency sau khi tạo (`go mod tidy` / `uv sync`). Hỏi khi interactive; tắt khi dùng `-y`                                                  |
| `--git` / `--no-git`         | `git init` và commit đầu tiên. Hỏi khi interactive; tắt khi dùng `-y`                                                                           |
| `--no-manifest`              | Không ghi `zealakit.json` vào project                                                                                                           |
| `--preset <name>`            | Dùng preset đã lưu; flag truyền vào sẽ ghi đè preset                                                                                            |
| `--config <file>`            | Đọc preset và mặc định từ một file config JSON chỉ định                                                                                         |
| `--save-preset <name>`       | Lưu template và recipe đã chọn thành preset người dùng                                                                                          |
| `--stack <members>`          | Workspace nhiều app (vd. `web=next,api=hono`)                                                                                                   |
| `--trust-external`           | Tin cậy và tải recipe ngoài (path/`github:`) khi chạy không tương tác                                                                           |
| `--json`                     | Chỉ non-interactive (cần `-y`, `-w`, `--preset`, `--dry-run` hoặc `--stack`): một JSON result hoặc `{ ok: false, error }` ở stdout, stderr rỗng |
| `--dry-run`                  | Xem trước kế hoạch, không ghi file                                                                                                              |
| `-h, --help`                 | Xem trợ giúp                                                                                                                                    |
| `-V, --version`              | Xem phiên bản                                                                                                                                   |

### `zealakit check`

Kiểm tra tuân thủ cấu trúc, manifest, dependency, `.env` và skill/doc của AI agent theo `zealakit.json` (chạy offline mặc định):

```bash
zealakit check                  # kiểm tra cấu trúc và quy tắc tuân thủ
zealakit check --strict         # nâng cảnh báo thành lỗi
zealakit check --fix            # tự sửa liên kết .cursor, agent-entry bị thiếu, skill (cần git tree sạch hoặc --force)
zealakit check --json           # chẩn đoán cấu trúc JSON (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Thoát `0` khi đạt chuẩn và `3` khi có lỗi hoặc thiếu `zealakit.json`. Hỗ trợ cả stack workspace và `--app <name>`.

### `zealakit skill install`

Cài skill đóng gói của Zealakit (`skills/zealakit/SKILL.md` và `reference.md`) vào `.agents/skills/zealakit/` (kèm symlink `.cursor -> .agents`) để AI agent đi theo vòng lặp inspect → plan → create/add → check:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
```

### `zealakit add`

Thêm recipe vào project đã tạo (cần `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # xem diff rồi xác nhận
zealakit add vitest --dry-run           # chỉ xem trước
zealakit add github-actions -y --json   # không tương tác, đầu ra JSON
```

`add` tạo lại project bằng kit đang cài, có và không có recipe mới, rồi chỉ áp dụng phần khác biệt — project nguyên bản sẽ giống hệt `create -w <tất cả recipe>`. Dependency và script được merge vào manifest (`package.json`, `go.mod` hoặc `pyproject.toml`); file bạn đã sửa **không bao giờ bị ghi đè âm thầm** (hiển thị là conflict kèm patch để tự áp dụng, hoặc dùng `--overwrite-files`; bản gốc được backup). Từ chối chạy khi git tree chưa sạch trừ khi có `--force`. Tùy chọn: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### Recipe ngoài, stack, MCP và API

- **Recipe ngoài**: `-w ./my-recipe` hoặc `-w github:owner/repo/path#ref` — chỉ là dữ liệu (không chạy code), cần xác nhận (`--trust-external` khi không tương tác) trước khi tải/giải nén. Xem [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md); tạo bằng `zealakit recipe init|validate`.
- **Stack**: `zealakit create shop --stack web=next,api=hono -w web:mui,api:biome -y` tạo workspace với `apps/web`, `apps/api`, `packages/contracts` và `zealakit.json` `schemaVersion: 2`; dùng `zealakit add <recipe> --app web`. `check`, `doctor` và `outdated` hỗ trợ toàn bộ app trong stack.
- **MCP**: `zealakit mcp --root <dir>` cung cấp 8 tool (`list_templates`, `list_recipes`, `plan`, `create`, `add`, `check`, `doctor`, `outdated`) với cổng xác nhận (xem [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)); **API**: `import { createZealakit } from "zealakit/api"` (xem [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md)).
- Dạng gốc `zealakit [name] -t …` và lệnh `discovery` đã bị **gỡ bỏ**: dùng `zealakit create`.

### `zealakit outdated`

`zealakit outdated` so sánh range dependency của project (từ template/recipe) với những gì kit đang cài sẽ ghi hôm nay; chỉ báo cáo, không sửa file (`--json` cho máy đọc, dùng `--trust-external` nếu có recipe GitHub chưa cache).

### `zealakit doctor`

Chạy `zealakit doctor` ở mọi nơi để kiểm tra toolchain Node/Go/Python (`uv`); chạy trong project đã tạo (hoặc `--cwd`) để đính kèm `diagnostics[]` và kiểm tra thêm `zealakit.json`, symlink `.cursor → .agents`, file recipe bị thiếu, `.env` so với `.env.example` và dependency đã cài. Lỗi thoát `3`; cảnh báo thì không.

### Truy vấn metadata (`zealakit info`)

`zealakit info` in template, recipe, ecosystem, category và quy tắc tương thích từ registry. Thêm `--json` để nhận envelope có `schemaVersion: 5`.

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe biome
zealakit info --json --category orm
```

Các filter kết hợp bằng AND; giá trị sai trong chế độ `--json` thoát `2` với `{ ok: false, error }` ở stdout và stderr rỗng.

Template Python dùng [uv](https://docs.astral.sh/uv/) (`uv sync`, `uv run …`); `zealakit doctor` kiểm tra xem `uv` đã cài chưa, và `--install` chạy `uv sync`.

Lệnh khác: `zealakit check`, `zealakit add`, `zealakit skill install`, `zealakit preset`, `zealakit recipe`, `zealakit info`, `zealakit doctor`, `zealakit outdated`, `zealakit mcp`.

**Quy tắc**

- Tên project theo quy ước npm (chữ thường, không khoảng trắng) và tránh tên module dành riêng của hệ điều hành / ngôn ngữ.
- Thư mục đã có nội dung sẽ hỏi trước khi ghi đè; với `-y` sẽ bị từ chối trừ khi truyền `--force`.
- Recipe sai hoặc xung đột bị từ chối **trước khi** ghi file.
- Generate ghi vào thư mục tạm, validate, rồi mới commit — lỗi giữa chừng không để lại project mới bị dở dang.
- `--dry-run` dùng cùng logic resolve/validate như generate thật (kể cả recipe mặc định và `dependsOn`), in preview, thoát `0` nếu sẵn sàng hoặc `3` nếu bị chặn.
- Mã thoát: `0` thành công hoặc hủy, `2` dùng sai flag, `3` lỗi validate/tương thích/tuân thủ, `1` lỗi bất ngờ.

---

## Cấu hình

### `zealakit.json`

Mỗi project được tạo ra đều ghi `zealakit.json` (`kitVersion`, `template`, `recipes` đã resolve, `requestedRecipes`, `createdAt`); schema đi kèm package (`schema/zealakit.schema.json`), tắt bằng `--no-manifest`. Cài đặt hoặc git thất bại không làm hỏng việc tạo project (file đã được ghi, chỉ in cảnh báo, exit code vẫn là `0`).

### Preset

```bash
zealakit preset save team-next -t next -w biome,zustand --pm pnpm
zealakit create my-app --preset team-next
zealakit preset list        # đọc thêm ./zealakit.config.json: { "presets": { … } }
```

Preset người dùng nằm ở `~/.config/zealakit/config.json` (đổi bằng `$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` và file truyền qua `--config <file>`; file sau ưu tiên hơn. `./zealakit.config.json` không bao giờ tự chạy `install` âm thầm nếu không truyền `--install` hoặc `--config` tường minh. Ngoài `presets`, file config có thể đặt `defaults` cho mọi lần `create`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true },
  "presets": {
    "team-next": { "template": "next", "recipes": ["biome", "mui", "vitest", "github-actions"] }
  }
}
```

CLI, các JSON output và `zealakit.json` được khóa bằng contract test + JSON Schema trong `schema/` — xem [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Template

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

Mọi project Node đều có TypeScript, path alias và tài liệu agent (`.agents/`, `AGENTS.md`, kèm các skill `solid` và `clean-architecture` đã đồng bộ cùng hướng dẫn template không gắn cứng phiên bản và giữ nguyên kiến trúc DDD). Template Go kèm agent docs và Makefile; recipe Go gồm PostgreSQL (`database/sql` + pgx), MySQL (`database/sql` + go-sql-driver/mysql), MongoDB (Go Driver v2), Redis, `sqlc` và `goose`. Template Python (`fastapi-api`, `python-worker`) dùng `uv`, `pytest`, `ruff`, kiến trúc DDD và tài liệu agent.

---

## Recipe

Mỗi nhóm độc quyền (linter, state, UI kit, HTTP client, ORM, …) chỉ chọn **tối đa một** recipe.

Ngoại lệ:

- **`storybook`**, **`vitest`**, **`tanstack-query`**, **`docker`**, **`docker-go`**, **`goose`**, **`redis`**, **`alembic`**, **`postgres-python`**, **`docker-python`** — không độc quyền; có thể dùng kèm bất kỳ recipe tương thích nào (`tanstack-query` cũng dùng chung được với Ky/Axios)
- **`client-shared-pieces`** — tự thêm trên Vite, Astro, Next và Nuxt

| Recipe                  | Nhóm           | Template                             | Nội dung                                                   |
| ----------------------- | -------------- | ------------------------------------ | ---------------------------------------------------------- |
| `oxc`                   | Linter         | Tất cả template Node                 | Oxlint + Oxfmt (lint + format nhanh)                       |
| `biome`                 | Linter         | Tất cả template Node                 | Script lint + format                                       |
| `eslint`                | Linter         | Tất cả template Node                 | ESLint flat config                                         |
| `zustand`               | State          | Vite React, Astro, Next              | Ví dụ store Zustand                                        |
| `pinia`                 | State          | Vite Vue, Nuxt                       | Ví dụ store Pinia                                          |
| `nanostores`            | State          | Vite, Astro, Next, Nuxt              | Ví dụ Nanostores                                           |
| `hookform-zod`          | Forms          | Vite React, Astro, Next              | React Hook Form + Zod                                      |
| `vee-validate-zod`      | Forms          | Vite Vue, Nuxt                       | VeeValidate + Zod                                          |
| `kyjs`                  | HTTP           | Vite, Astro, Next, Nuxt              | Client Ky                                                  |
| `axios`                 | HTTP           | Vite, Astro, Next, Nuxt              | Client Axios                                               |
| `antd`                  | UI             | Vite React, Astro, Next              | Ant Design                                                 |
| `mui`                   | UI             | Vite React, Astro, Next              | MUI                                                        |
| `shadcn-ui`             | UI             | Vite React, Astro, Next              | Tailwind + shadcn/ui                                       |
| `shadcn-vue`            | UI             | Vite Vue, Nuxt                       | Tailwind + shadcn-vue                                      |
| `nuxt-ui`               | UI             | Vite Vue, Nuxt                       | Tailwind + Nuxt UI                                         |
| `storybook`             | Docs / testing | Vite, Astro, Next, Nuxt              | Config + script Storybook                                  |
| `docs`                  | Tài liệu       | Tất cả template Node                 | Quy trình README cho agent + `docs:check`                  |
| `docs-go`               | Tài liệu       | Template Go                          | Quy trình README cho agent (skill `repo-docs`)             |
| `docs-python`           | Tài liệu       | Template Python                      | Quy trình README cho agent (skill `repo-docs`)             |
| `vitest`                | Testing        | Vite, Astro, Next, Nuxt              | Vitest + Testing Library, test mẫu                         |
| `tanstack-query`        | Data fetching  | Vite React/Vue/Svelte, Next, Nuxt    | Query provider + hook mẫu                                  |
| `better-auth`           | Auth           | Next, Nuxt, Hono, Astro hybrid       | Better Auth server + client + route handler                |
| `nest-auth`             | Auth           | Nest                                 | Endpoint đăng nhập JWT + bearer-token guard                |
| `github-actions`        | CI             | Tất cả template Node                 | Workflow CI theo các recipe đã chọn                        |
| `docker`                | Hạ tầng        | Nest, Hono, Next, Nuxt               | Dockerfile + compose (+ service DB khi có ORM)             |
| `type-orm`              | ORM            | Nest, Hono, Next, Nuxt, Astro hybrid | TypeORM + skill agent                                      |
| `mikro-orm`             | ORM            | Nest, Hono, Next, Nuxt, Astro hybrid | MikroORM + skill agent                                     |
| `drizzle-orm`           | ORM            | Nest, Hono, Next, Nuxt, Astro hybrid | Drizzle + script drizzle-kit                               |
| `prisma`                | ORM            | Nest, Hono, Next, Nuxt, Astro hybrid | Prisma schema + migrate                                    |
| `postgres`              | Database       | Template Go                          | `database/sql` + driver pgx                                |
| `mysql`                 | Database       | Template Go                          | `database/sql` + driver MySQL                              |
| `mongodb`               | Database       | Template Go                          | MongoDB Go Driver v2                                       |
| `docker-go`             | Hạ tầng        | Template Go                          | Dockerfile + compose (+ service DB khi có recipe database) |
| `sqlalchemy`            | ORM            | FastAPI                              | SQLAlchemy 2 + repository adapter                          |
| `alembic`               | Migrations     | FastAPI (cần `sqlalchemy`)           | Cấu hình Alembic + migration đầu tiên                      |
| `postgres-python`       | Hạ tầng        | Template Python                      | psycopg 3 + `DATABASE_URL`                                 |
| `docker-python`         | Hạ tầng        | Template Python                      | uv Dockerfile + compose                                    |
| `github-actions-python` | CI             | Template Python                      | Workflow `uv sync`, ruff, pytest                           |
| `github-actions-go`     | CI             | Template Go                          | Workflow `go vet` / `go test` / `go build`                 |
| `goose`                 | Migrations     | Template Go (cần `postgres`/`mysql`) | Embedded SQL migrations + `cmd/migrate`                    |
| `sqlc`                  | ORM            | Template Go (cần `postgres`/`mysql`) | `sqlc.yaml` + query mẫu                                    |
| `redis`                 | Hạ tầng        | Template Go                          | Client go-redis + `REDIS_URL`                              |

Recipe ORM không gắn cứng driver. Sau khi scaffold, cài driver DB (`pg`, `mysql2`, …) và làm theo skill trong `.agents/skills/<orm>/`.

**Lưu ý hybrid:** ORM trên Next, Nuxt, Astro hybrid, v.v. chỉ phù hợp project **nhỏ** — không mạnh bằng backend framework thuần. Nên dùng backend framework cho API production. CLI cảnh báo ở chế độ tương tác và `--dry-run`.

### Ví dụ

```bash
# SPA: Oxc, Zustand, form, Ky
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
├─ .agents/          # Skill & rule cho coding agent
├─ AGENTS.md
├─ package.json
└─ …
```

Zealakit chỉ chạy lúc tạo project. App sinh ra không phụ thuộc runtime vào Zealakit và không ép buộc package manager.

Cài và chạy bằng client bạn chọn:

```bash
cd my-app
npm install && npm run dev
# hoặc: pnpm install && pnpm dev
# hoặc: yarn && yarn dev
# hoặc: bun install && bun run dev
```

---

## FAQ

**Zealakit có tự cài dependency không?**  
Mặc định là không. Ở chế độ tương tác CLI sẽ hỏi trước khi chạy install; với `-y` hoặc `--json` thì bỏ qua trừ khi truyền `--install` tường minh.

**Có chọn hai linter / state / UI kit được không?**  
Không — các nhóm đó độc quyền. Storybook là ngoại lệ.

**Sửa code sau khi generate được không?**  
Được. Coi như một project bình thường.

**Hỗ trợ monorepo / đa ứng dụng?**  
Có — dùng `--stack web=next,api=hono` (tạo `apps/web`, `apps/api`, `packages/contracts` và `zealakit.json` `schemaVersion: 2`). Mỗi app vẫn là một project zealakit độc lập.

---

## Mã thoát

| Mã  | Ý nghĩa                                          |
| --- | ------------------------------------------------ |
| `0` | Thành công, hoặc người dùng hủy prompt           |
| `1` | Lỗi nội bộ bất ngờ                               |
| `2` | Dùng sai (flag lạ, giá trị sai, recipe xung đột) |
| `3` | Lỗi validate, tương thích hoặc kiểm tra project  |

Mã thoát thuộc hợp đồng ổn định — xem [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Giấy phép

[MIT](https://github.com/zealakit/zealakit/blob/main/LICENSE)

Mã nguồn: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
