# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Một recipe có thể nằm bên ngoài kit dưới dạng thư mục **dữ liệu** — không có gì bên trong được thực thi.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder
zealakit recipe validate ./acme-auth      # schema + stage it on every compatible template
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Format

```
acme-auth/
  recipe.json          # data form of a recipe (schema/recipe.schema.json)
  shared/              # copied into every project (like built-in recipes)
  overlays/<template>/ # per-template files
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` khai báo `id`, `name`, `category`, `supportedScopes`, các trường tùy chọn `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules`, hoặc `python` (`dependencies`, `devDependencies`, `dev`), và `transforms` — theo từng template: `{ file, pattern, flags, replacement }`, `{ file, append }` hoặc `{ file, marker, insert }`. Truyền `--ecosystem python` (hoặc `go`) cho `zealakit recipe init` khi tạo recipe không thuộc Node.

## Trust rules

- **Không chạy mã.** `finalize` và bất kỳ trường dạng mã nào đều bị từ chối; chỉ áp dụng tệp, gộp gói và biến đổi văn bản.
- **Tăng cường bảo mật gói và biến đổi.** Các script vòng đời npm (`preinstall`, `install`, `postinstall`, `prepare`, v.v.) và các specifier phụ thuộc không thuộc registry (URL git, tarball, `file:`, `github:`, `npm:`, viết tắt repo) đều bị chặn; các regex biến đổi được kiểm tra chống lại mẫu ReDoS (lượng từ lồng nhau và tham chiếu ngược).
- **Giới hạn lưu trữ và an toàn đường dẫn.** Liên kết tượng trưng ở bất kỳ đâu trong thư mục (hoặc trong tệp lưu trữ tải về) đều bị từ chối; tệp lưu trữ có đường dẫn tuyệt đối, ổ đĩa/dấu gạch chéo ngược Windows, hoặc `..` sẽ bị từ chối. Tải tệp lưu trữ GitHub áp dụng giới hạn 16 MiB nén, 32 MiB giải nén, 2.000 mục và thời gian chờ 15 giây. Mọi thao tác ghi vẫn phải qua bước kiểm tra staging thông thường.
- Một external recipe không bao giờ có thể thay thế một id tích hợp sẵn.
- Bạn luôn thấy nguồn (và đối với GitHub, là commit SHA mà ref phân giải tới). Lần chạy tương tác sẽ hỏi xác nhận; `-y`, `--json`, `--dry-run`, `check`, `doctor`, và `outdated` không tải nguồn GitHub chưa có trong cache qua mạng trừ khi truyền `--trust-external`.
- `zealakit.json` ghi lại `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor`, và `outdated` sẽ phân giải lại chúng (nguồn GitHub được ghim vào SHA đã ghi).
- Nguồn GitHub được cache tại `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
