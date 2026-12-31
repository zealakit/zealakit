# External Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

External recipe nằm bên ngoài Zealakit dưới dạng thư mục **thuần dữ liệu** — không có mã nào được thực thi.

```bash
zealakit recipe init acme-auth            # tạo thư mục recipe (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # kiểm tra schema + stage trên mọi template tương thích
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Cấu trúc

```text
acme-auth/
  recipe.json          # khai báo dữ liệu (schema/recipe.schema.json)
  shared/              # sao chép vào mọi dự án tương thích
  overlays/<template>/ # ghi đè theo từng template
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` khai báo `id`, `name`, `category`, `supportedScopes`, các trường tùy chọn `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, gộp gói (`npm`, `go.modules`, `python`), và `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }`, hoặc `{ file, marker, insert }`).

## Quy tắc Tin cậy & Bảo mật

- **Không chạy mã:** `finalize` và các trường dạng mã bị từ chối. Chỉ sao chép tệp, gộp gói và biến đổi văn bản.
- **Khóa gói & regex:** Chặn lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare`, v.v.) và specifier ngoài registry (git URL, tarball, `file:`, `github:`, `npm:`, shorthand repo). Regex biến đổi được kiểm tra chống ReDoS.
- **Giới hạn đường dẫn & archive:** Từ chối mọi symlink, đường dẫn tuyệt đối, ổ đĩa/dấu gạch chéo ngược Windows và `..`. Tarball GitHub giới hạn `16 MiB` nén, `32 MiB` giải nén, `2.000` mục, timeout `15s` và `redirect: "error"`.
- **Không ghi đè ID có sẵn:** External recipe không bao giờ thay thế ID tích hợp.
- **Xác nhận & ghim SHA:** Chế độ tương tác hỏi trước khi áp dụng; `-y`, `--json`, `--dry-run`, `check`, `doctor` và `outdated` từ chối tải GitHub chưa có cache nếu thiếu `--trust-external`. `zealakit.json` ghi `externalRecipes: [{ id, source, ref?, sha? }]` ghim theo commit SHA, lưu cache tại `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
