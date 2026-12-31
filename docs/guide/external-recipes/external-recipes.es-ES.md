# Recipes externos

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Los recipes externos viven fuera de Zealakit como carpetas **solo de datos**: nada dentro de ellas se ejecuta.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Formato

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` declara `id`, `name`, `category`, `supportedScopes`, los campos opcionales `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, las fusiones de paquetes (`npm`, `go.modules`, `python`) y `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }` o `{ file, marker, insert }`).

## Reglas de confianza y seguridad

- **Cero ejecución de código:** Se rechazan `finalize` y los campos con aspecto de código. Solo se aplican copias de archivos, fusiones de paquetes y transformaciones de texto.
- **Endurecimiento de paquetes y regex:** Se bloquean los scripts de ciclo de vida (`preinstall`, `install`, `postinstall`, `prepare`, etc.) y los especificadores de dependencia ajenos al registro (URL de git, tarballs, `file:`, `github:`, `npm:`, atajos de repositorio). Las regex de transformación se comprueban contra patrones ReDoS.
- **Límites de ruta y archivo:** Se rechazan los enlaces simbólicos en cualquier parte de carpetas locales o archivos, junto con rutas absolutas, de unidad/barra invertida de Windows o `..`. Los tarballs de GitHub aplican `16 MiB` comprimidos, `32 MiB` extraídos, `2,000` entradas, un tiempo de espera de `15s` y `redirect: "error"`.
- **Sin sombreado:** Los recipes externos no pueden sustituir IDs integrados.
- **Aprobación explícita y fijación:** Las ejecuciones interactivas preguntan antes de aplicar; `-y`, `--json`, `--dry-run`, `check`, `doctor` y `outdated` rechazan descargas de GitHub sin caché si falta `--trust-external`. `zealakit.json` registra `externalRecipes: [{ id, source, ref?, sha? }]` fijado al SHA del commit, en caché bajo `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
