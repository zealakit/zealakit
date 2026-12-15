# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

Una receta puede vivir fuera del kit como una carpeta de **datos** — nada en ella se ejecuta.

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

`recipe.json` declara `id`, `name`, `category`, `supportedScopes`, los campos opcionales `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules`, o `python` (`dependencies`, `devDependencies`, `dev`), y `transforms` — por plantilla: `{ file, pattern, flags, replacement }`, `{ file, append }` o `{ file, marker, insert }`. Pasa `--ecosystem python` (o `go`) a `zealakit recipe init` al crear recetas que no sean de Node.

## Trust rules

- **No se ejecuta código.** `finalize` y cualquier campo similar a código se rechazan; solo se aplican archivos, fusiones de paquetes y transformaciones de texto.
- **Endurecimiento de paquetes y transformaciones.** Los scripts de ciclo de vida de npm (`preinstall`, `install`, `postinstall`, `prepare`, etc.) y los especificadores de dependencias fuera del registro (URLs de git, tarballs, `file:`, `github:`, `npm:`, abreviaturas de repositorios) se bloquean; las expresiones regulares de transformación se comprueban contra patrones ReDoS (cuantificadores anidados y referencias inversas).
- **Límites de archivo y seguridad de rutas.** Los enlaces simbólicos en cualquier parte de la carpeta (o en un archivo descargado) se rechazan; los archivos con rutas absolutas, unidades/barras invertidas de Windows o `..` se rechazan. Las descargas de archivos de GitHub aplican límites de 16 MiB comprimidos, 32 MiB extraídos, 2,000 entradas y un tiempo de espera de 15s. Todas las escrituras siguen pasando por las comprobaciones normales de preparación.
- Una receta externa nunca puede reemplazar un id integrado.
- Siempre ves la fuente (y, para GitHub, el SHA del commit al que se resolvió la referencia). Las ejecuciones interactivas piden confirmación; `-y`, `--json`, `--dry-run`, `check`, `doctor` y `outdated` no obtienen fuentes de GitHub no almacenadas en caché a través de la red a menos que se pase `--trust-external`.
- `zealakit.json` registra `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor` y `outdated` las vuelven a resolver (las fuentes de GitHub se fijan al SHA registrado).
- Las fuentes de GitHub se almacenan en caché en `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
