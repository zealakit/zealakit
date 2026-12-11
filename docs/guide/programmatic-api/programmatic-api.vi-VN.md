# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit có thể được sử dụng từ TypeScript mà không cần gọi CLI. API này là một lớp façade mỏng bọc trên cùng registry, tầng truy vấn metadata, quy trình scaffold và trình kiểm tra tuân thủ cấu trúc mà CLI sử dụng.

**Phân phối:** gói npm `zealakit` cung cấp API dưới subpath `zealakit/api` (ESM, kèm sẵn types) ngay bên cạnh CLI. Bên trong repo này, cùng mã nguồn đó là `@zealakit/core` cộng với `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- Không sử dụng terminal, TTY, `@clack/prompts` hay `process.exit`.

## Register ecosystems

Việc đăng ký là tường minh và an toàn; `createZealakit` không bao giờ import động các gói hệ sinh thái. Chỉ sử dụng những hệ sinh thái bạn cần.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

Cả ba hệ sinh thái:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- Các id hệ sinh thái trùng lặp hoặc không xác định sẽ ném lỗi trước khi có bất kỳ tác dụng phụ đăng ký nào.
- Mỗi lần gọi `createZealakit()` sẽ tạo một thực thể `Registry` cô lập (được giới hạn phạm vi qua `AsyncLocalStorage`) để nhiều thực thể với các hệ sinh thái khác nhau không bao giờ rò rỉ trạng thái sang nhau.

## Metadata

Mọi kết quả đều là bản chụp tách biệt với thứ tự xác định.

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();
```

## Scaffold plan (read-only)

```ts
const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

if (plan.blockers.length > 0) {
  // report plan.blockers / plan.checks / plan.packages
}
```

Việc lập kế hoạch không bao giờ ghi tệp hay tạo thư mục.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Chạy cùng quy trình staging → validate → atomic commit như CLI, bao gồm gộp manifest, `.cursor → .agents`, và kiểm tra hợp lệ đầu ra được tạo.
- Từ chối các cấu hình không hợp lệ và thư mục đích không trống (ngữ nghĩa `yes` không tương tác) trước khi ghi.
- `recipeIds` trong kết quả khớp với tập recipe đã được phân giải theo kế hoạch.

### Multi-app stacks (`monorepo` and `polyrepo`)

```ts
const stackPlan = zealakit.scaffold.planStack(
  {
    projectName: "shop",
    mode: "polyrepo", // or "monorepo" (default)
    members: [
      { name: "web", templateId: "next", recipeIds: ["oxc"] },
      { name: "api", templateId: "gin-api", recipeIds: [] },
    ],
  },
  { cwd: "/tmp/work" },
);

if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(
    {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "next", recipeIds: ["oxc"] },
        { name: "api", templateId: "gin-api", recipeIds: [] },
      ],
    },
    { cwd: "/tmp/work" },
  );
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## Errors

| Lỗi | Phát sinh bởi |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | cấu hình không hợp lệ, thư mục đích không trống, kiểm tra kế hoạch/đầu ra |
| `ScaffoldCommitError` (đường dẫn sao lưu/tạm trên đối tượng lỗi) | lỗi hệ thống tệp/commit |

API lập trình không sử dụng mã thoát.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` chạy kiểm tra tuân thủ ngoại tuyến về cấu trúc, tài liệu/skill cho agent, manifest/dependency và `.env`, trả về `ProjectCheckReport` có cấu trúc (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` tuân theo [stability.vi-VN.md](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md): danh sách export lúc runtime được khóa bởi `tests/unit/api-public-exports.test.ts`, và gói tarball sau khi đóng gói được cài đặt, thực thi và kiểm tra kiểu bằng `pnpm test:pack`.
