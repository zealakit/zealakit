# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Referencia completa de comandos, reglas de configuración y códigos de salida para `zealakit`.

## Requirements

- **Node.js 22.12+** para la CLI (la plantilla `nuxt` requiere Node.js 22.22+).
- **Go 1.22+** para plantillas de Go (opcional para otros ecosistemas).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** para plantillas de Python (opcional para otros ecosistemas).
- **Rust (`rustup` / `cargo`)** para plantillas de Rust y `tauri-shell` (opcional para otros ecosistemas).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Opción | Descripción |
| --- | --- |
| `-t, --template <id>` | Elige una plantilla base manualmente (por defecto: `vite-react`) |
| `-w, --with <recipes>` | IDs de recipe separados por comas (p. ej. `oxc,zustand`) |
| `--ui <recipe>` | ID de recipe de librería UI (o `none`; p. ej., `react-native-reusables` incluye `nativewind` automáticamente) |
| `--styling <recipe>` | ID de recipe del sistema de estilos (o `none`; p. ej., `nativewind`) |
| `-y, --yes` | Modo no interactivo; rechaza un destino no vacío (requiere nombre de proyecto) |
| `--force` | Sobrescribe un directorio de destino no vacío sin preguntar |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` o `bun` para la instalación y los siguientes pasos (por defecto: detectado; los monorepos usan `pnpm` por defecto) |
| `--install` / `--no-install` | Instala las dependencias tras generar (`go mod tidy` / `uv sync`). Se pregunta en modo interactivo; desactivado con `-y` |
| `--git` / `--no-git` | Ejecuta `git init` y un commit inicial. Se pregunta en modo interactivo; desactivado con `-y` |
| `--no-manifest` | No escribe `zealakit.json` en el proyecto |
| `--config <file>` | Carga `defaults` desde un archivo JSON de configuración explícito |
| `--stack <members>` | Topología multiaplicación (p. ej. `web=next,api=hono`) |
| `--mode <mode>` | Topología multiaplicación para `--stack`: `monorepo` (por defecto, workspace de Node) o `polyrepo` (repositorios hermanos multiecosistema) |
| `--turbo` | Activa Turborepo (`turbo.json`) para estructuras monorepo |
| `--in-place` / `--here` | Genera en el directorio actual en lugar de crear `<project-name>/` |
| `--trust-external` | Confía y obtiene recipes externos de ruta/`github:` de forma no interactiva |
| `--json` | Solo modo no interactivo (requiere `-y`, `-w`, `--ui`, `--styling`, `--dry-run` o `--stack`): un resultado JSON o sobre `{ ok: false, error }` en stdout, stderr vacío |
| `--dry-run` | Previsualiza el plan sin escribir archivos |
| `-h, --help` | Muestra la ayuda |
| `-V, --version` | Muestra la versión |

### Rules

- Los nombres de proyecto siguen las reglas de npm (minúsculas, sin espacios) y no pueden usar nombres de módulos reservados de Windows o del ecosistema.
- Las carpetas existentes no vacías preguntan antes de sobrescribir; con `-y` se rechazan salvo que se pase `--force`.
- Los recipes inválidos o en conflicto se rechazan **antes** de escribir cualquier archivo.
- La generación prepara los archivos en un directorio temporal, valida el resultado y luego confirma: una ejecución fallida no deja un proyecto nuevo a medio escribir.
- `--dry-run` usa la misma resolución y validación que una ejecución real, imprime una vista previa y sale con `0` cuando está listo o `3` cuando está bloqueado.

---

## `zealakit check`

Verifica el cumplimiento estructural, de manifiesto, dependencias, `.env` / `.env.example` solo con claves, i18n, layout shell y skills/documentación de agentes de IA frente a `zealakit.json` (sin conexión por defecto):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Sale con `0` cuando cumple y con `3` ante errores de cumplimiento o ausencia de `zealakit.json`. También comprueba cada miembro del workspace del stack o `--app <name>`.

---

## `zealakit skill`

Instala el agent skill incluido de Zealakit (`skills/zealakit/SKILL.md` y `reference.md`) en `.agents/skills/zealakit/` (y el enlace simbólico `.cursor -> .agents`) y gestiona los skills progresivos (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

Explora herramientas externas seleccionadas para desarrolladores (`open-code-review`, `graphify`, `token-economizer`, `ponytail`, `claude-bughunter`, `dify`). El descubrimiento es estrictamente **opcional y de solo lectura** (nunca se instalan automáticamente en la configuración del harness anfitrión): omite consultas proactivas cuando ya exista un plugin, skill o CLI equivalente, salvo solicitud explícita o al ejecutar la comprobación previa a la instalación. `guide` ejecuta sin conexión un **control previo de seguridad e inyección de prompts** con aviso de datos no confiables, y `upgrade` sigue los lanzamientos con una caché TTL local (`3`/`7`/`30` días, por defecto `7`) y respaldo sin conexión:

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

Añade recipes a un proyecto existente (requiere `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` regenera con y sin los nuevos recipes y aplica únicamente la diferencia. Los archivos que hayas editado nunca se sobrescriben en silencio: los conflictos se listan con parches para aplicarlos manualmente (o pasa `--overwrite-files`). Rechaza un árbol git sucio salvo que se pase `--force`. Opciones: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: Compara los rangos de dependencias declarados con el kit actual (`package | project | kit | source | status`, o `--json`) sin modificar archivos.
- **`zealakit doctor`**: Inspecciona las cadenas de herramientas de Node/Go/Python (`uv`); dentro de un proyecto generado, adjunta `diagnostics[]` de cumplimiento, `.env` frente a `.env.example`, `.cursor -> .agents` y dependencias instaladas. Los fallos salen con `3`.
- **`zealakit info --json`**: Imprime plantillas, recipes, ecosistemas, categorías y reglas de compatibilidad (`schemaVersion: 5`). Los filtros (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) se combinan con semántica AND.
- **`zealakit mcp --root <dir>`**: Ejecuta el servidor MCP por stdio confinado a `--root` (`--read-only`, `--allow-network`, `--allow-destructive`) — consulta [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md).

---

## Configuration (`zealakit.json` & Defaults)

Cada proyecto generado registra `kitVersion`, `template`, `recipes`, `requestedRecipes` y `createdAt` en `zealakit.json`. `$schema` apunta a `./node_modules/zealakit/schema/zealakit.schema.json` cuando está presente en local, o recurre a la URL de esquema fijada a `kitVersion`. Desactívalo con `--no-manifest`.

Los valores por defecto se cargan desde `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` y `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Código | Significado                                                             |
| ------ | ----------------------------------------------------------------------- |
| `0`    | Éxito, o el usuario canceló un aviso interactivo                        |
| `1`    | Error interno inesperado                                                |
| `2`    | Uso inválido (flag desconocido, valor incorrecto, recipes en conflicto) |
| `3`    | Error de validación, compatibilidad o comprobación del proyecto         |

Los códigos de salida forman parte del contrato de estabilidad — consulta [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md).
