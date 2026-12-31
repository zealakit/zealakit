# Referencia del CLI de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Referencia completa de comandos, reglas de configuración y códigos de salida de `zealakit` (`v1.0.0-beta.13`).

## Requisitos

- **Node.js 22.12+** para el CLI (el template `nuxt` requiere Node.js 22.22+).
- **Toolchains de ecosistema opcionales:** Go 1.22+ · Python 3.11+ y [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust para builds nativos de `bloom`.

## Mapa de comandos

| Grupo                                | Comandos                                         |
| ------------------------------------ | ------------------------------------------------ |
| Scaffolding del proyecto             | `create`, `add`, `recipe`                        |
| Auditoría y mantenimiento            | `check`, `deps`, `outdated`, `doctor`            |
| Análisis y flujo de trabajo          | `analyze`, `plan`, `review`, `workflow`          |
| Satélites y setup                    | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, herramientas e integraciones | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## Scaffolding del proyecto

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| Opción | Descripción |
| --- | --- |
| `-t, --template <id>` | Id del template base (predeterminado: `vite-react`) |
| `-w, --with <recipes>` | IDs de recipe separados por comas (p. ej. `oxc,zustand`) |
| `--ui <recipe>` | Id del recipe de la biblioteca de UI (o `none`; p. ej. `react-native-reusables` incluye `nativewind`) |
| `--styling <recipe>` | Id del recipe de estilos (o `none`) |
| `-y, --yes` | No interactivo; rechaza destinos no vacíos (necesita un nombre de proyecto) |
| `--force` | Sobrescribe un directorio de destino no vacío |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` o `bun` (los monorepos usan `pnpm` de forma predeterminada) |
| `--install` / `--no-install` | Ejecuta la instalación de dependencias (`go mod tidy` / `uv sync`); desactivada con `-y` salvo `--install` |
| `--git` / `--no-git` | Ejecuta `git init` y el commit inicial; desactivado con `-y` salvo `--git` |
| `--no-manifest` | Omite escribir `zealakit.json` |
| `--config <file>` | Carga `defaults` desde un archivo JSON explícito |
| `--stack <members>` | Topología multiaplicación (p. ej. `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (predeterminado, workspace de Node) o `polyrepo` (repositorios hermanos entre ecosistemas) |
| `--turbo` | Activa de forma opt-in Turborepo (`turbo.json`) para monorepos |
| `--in-place` / `--here` | Hace el scaffold en el directorio actual en lugar de `<project-name>/` |
| `--trust-external` | Permite obtener recipes externos path/`github:` de forma no interactiva |
| `--dry-run` | Previsualiza sin escribir (`0` listo, `3` bloqueado) |
| `--json` | Emite un único sobre JSON en stdout con stderr vacío (requiere `-y`, `-w`, `--ui`, `--styling`, `--dry-run` o `--stack`) |
| `-h, --help` / `-V, --version` | Muestra la ayuda o la versión |

**Comportamiento:** Los nombres siguen las reglas de npm (minúsculas, sin espacios). Los recipes en conflicto o no válidos fallan antes de cualquier escritura. La salida se prepara en un directorio temporal, se valida y luego se confirma de forma atómica.

### `zealakit add <recipes...> [options]`

Añade recipes a un proyecto existente (requiere `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

Los archivos editados nunca se sobrescriben en silencio: los conflictos informan parches para aplicar a mano (o pasa `--overwrite-files`). Rechaza un árbol git sucio sin `--force`. Marcas: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Crea y valida recipes externos solo de datos (sin código ejecutable). Consulta [Recipes externos](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md).

`zealakit recipe resolve <intent> --json` elige un recipe compatible para una intención en un proyecto existente. `fetch-client` puede resolverse a `axios`. `relational-storage` puede resolverse a `drizzle-orm` solo en un template compatible. Previsualiza con `zealakit add <recipe> --dry-run` antes de aplicar. El [recorrido de la funcionalidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.es-ES.md) muestra los comandos comprobados de Contact Desk.

---

## Auditoría y mantenimiento

### `zealakit check [dir]`

Auditoría de conformidad sin conexión que cubre la estructura, `zealakit.json`, las dependencias, `.env` / `.env.example` solo con claves, los espacios de nombres de localización/LFS (para `scope: game`) y los skills del agente:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

También comprueba los miembros del workspace de stack (o `--app <name>`). Sale con `0` cuando cumple, y con `3` ante errores o si falta `zealakit.json`.

### `zealakit deps`

Auditoría de dependencias de solo lectura y opt-in, y planificación de actualizaciones por etapas en Node, Go, Python y Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Nunca edita manifiestos/lockfiles ni ejecuta instalaciones; enruta los scripts de ciclo de vida y los metadatos externos por `preInstallGate` y requiere confirmación explícita del usuario antes de cualquier comando de actualización.

### `zealakit outdated` y `zealakit doctor`

- **`zealakit outdated`**: Compara los rangos declarados con el kit instalado sin editar archivos (`--cwd`, `--json`).
- **`zealakit doctor`**: Sondea los toolchains de Node/Go/Python (`uv`); dentro de un proyecto generado, adjunta `diagnostics[]` de conformidad, comprobaciones de `.env`, `.cursor -> .agents` y las dependencias instaladas. Sale con `3` si falla.

---

## Análisis y flujo de trabajo

Comandos sin conexión y sin LLM que emiten paquetes deterministas `--json` o `--prompt` (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Paquete unificado de descubrimiento y análisis de negocio:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` crea los artefactos iniciales que falten en `docs/product/` sin sobrescribir archivos existentes.

### `zealakit plan`

Paquete del plan por fases de Product Factory (separado de `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` crea el maestro `docs/product/plan.md` más `docs/product/plans/01-foundation.md`.

### `zealakit review`

Revisión aislada sin conexión que combina comprobaciones de seguridad, comprobaciones de manifiesto/licencia, inspección de documentación/desfase, `zealakit check` y el estado de git (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Falla en modo fail-closed con salida `3` ante bloqueos `P0`/de seguridad. Incluye `resourceBudget` calculado a partir de la RAM/CPU del host.

Los comandos de artefactos están separados del informe de revisión. Previsualiza con `zealakit review --init-artifacts F-EXPORT --dry-run`, escribe el inventario con el mismo comando sin `--dry-run`, y luego ejecuta `zealakit review --check-artifacts --feature F-EXPORT`. Acepta un artefacto superado con `zealakit review --record-artifact <id>`. La captura y el vídeo también necesitan un `--approve-creative` humano. Consulta [Comprobar entregables](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.es-ES.md).

### `zealakit workflow [spec...]`

Orquestador delgado que delega en `/zlk-*` en las ramas de software y de medios/3D con una raíz `analyze` compartida, valores predeterminados sin carpetas (nunca crea `.zlak-flow/`), `none` para los pasos no listados y el respaldo `default model`:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

La forma abreviada en línea acepta `-`, `,`, `;`, `|`, `->` y saltos de línea de forma intercambiable. Marcas clave:

| Opción | Descripción |
| --- | --- |
| `--spec <text>` | Forma abreviada de paso/modelo en línea, o prompt |
| `--branch <mode>` | `software` (predeterminado), `media` o `both` |
| `--steps <list>` | Pasos activos separados por comas (`analyze,design,plan,coding,media,review,commit`), `all` o `none` |
| `--coder <profile>` / `--model <id>` | Sustitución del coder o del modelo a nivel de flujo de trabajo |
| `--step-models <map>` | Sustituciones de modelo por paso (`step=model,step2=model2`) |
| `--review-deep` | Delega la revisión a `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | Tope del bucle (techo: `5`) y la iteración actual (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Tope de subagentes y nivel de peso (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | Predeterminado `off` (sin paradas); `per-step` se pausa después de cada paso activo |
| `--approve <gate>` | Aprueba `commit`, `media-export` o `step:<step>` (repetible) |
| `--external-export` / `--user-prompt <text>` | Exige aprobación de exportación / detecta la intención del prompt por paso |
| `--dry-run` / `--json` / `--prompt` | Previsualiza sin mutar, o emite paquetes estructurados |
| `--summary` / `--feature <id>` | Traspaso compacto de la funcionalidad; ambas marcas son obligatorias juntas. `--json` sin `--summary` sale con `2` |

---

## Satélites y setup

Los packs satélite bajo demanda imprimen un prompt de confirmación de 3 opciones (salida `3`) cuando no están instalados; nunca se instalan solos:

- **`zealakit uxui`** — especificaciones UX/UI solo de texto (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — especificaciones, storyboards, hojas de cues y QA sin conexión (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — jerarquía de escena 3D, presupuestos PBR/LOD y auditoría (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — muestra los packs ya instalados, luego añade los packs que faltan y quita los packs que ya no están seleccionados. `--all` conserva todos los packs. `--packs` conserva la lista separada por comas. `--packs none` quita todos los packs que setup haya instalado. `--dry-run` imprime el plan de añadir y quitar y no cambia nada.

---

## Skills, herramientas, MCP e info

### `zealakit skill`

Instala el skill enrutador incluido en `.agents/skills/zealakit/` (con enlace simbólico a `.cursor -> .agents`) y gestiona los 8 skills progresivos opt-in (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Instala el plugin de host incluido. `zealakit plugin install` instala todos los hosts detectados. Un nombre de host instala uno de `claude`, `codex`, `dsh`, `antigravity` o `grok`. Vuelve a ejecutar el mismo comando para actualizar un plugin instalado. `--force` reinstala un plugin de host que ya está presente.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse Catalog)

Descubrimiento opt-in y de solo lectura de herramientas externas seleccionadas (`graphify`, `archify`, `dify`, `sculta`). Omite las búsquedas proactivas cuando hay una herramienta o skill equivalente activo, salvo que se pida o se ejecute la puerta de seguridad previa a la instalación:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` busca un plugin, skill o herramienta 3D existente. Si hay uno, úsalo. Si no hay ninguno, sugiere Sculta. Zealakit no instala Sculta.

### `zealakit mcp` y `zealakit info`

- **`zealakit mcp --root <dir>`**: Ejecuta el servidor MCP de stdio confinado a la raíz (`--read-only`, `--allow-network`, `--allow-destructive`). Consulta [Servidor MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md).
- **`zealakit info --json`**: Emite templates, recipes, ecosistemas, categorías y reglas de compatibilidad (`schemaVersion: 5`). Los filtros (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) se combinan con semántica AND. Pasa `--protocol --json` para el estado de Satellite Protocol v1.

---

## Configuración (`zealakit.json` y valores predeterminados)

Los proyectos generados registran `kitVersion`, `template`, `recipes`, `requestedRecipes` y `createdAt` en `zealakit.json` (`--no-manifest` lo omite). Los valores predeterminados del CLI se cargan desde `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` o `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Códigos de salida

| Código | Significado                                                               |
| ------ | ------------------------------------------------------------------------- |
| `0`    | Éxito, o el prompt interactivo se canceló                                 |
| `1`    | Error interno inesperado                                                  |
| `2`    | Uso no válido (marca desconocida, valor incorrecto, recipes en conflicto) |
| `3`    | Fallo de validación, compatibilidad, puerta de seguridad o `check`        |

Los códigos de salida forman parte del contrato de estabilidad; consulta [Contrato de estabilidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md).
