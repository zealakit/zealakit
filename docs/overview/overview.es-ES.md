# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Scaffolding de proyecto y comprobaciones para un agente de programación con IA.**

Zealakit da al agente un template, las recipes seleccionadas y un paso siguiente breve. El agente previsualiza un cambio, espera tu aprobación, escribe los archivos y comprueba el resultado. Puedes ejecutar tú los mismos comandos.

Usa Zealakit cuando quieras el mismo scaffold, el mismo conjunto de recipes y las mismas comprobaciones sin conexión en ejecuciones repetidas del agente. Una edición puntual en un repositorio existente puede quedar fuera de Zealakit cuando ese repositorio debe permanecer sin describir por el kit.

El catálogo tiene 31 templates y 96 recipes en `node`, `go`, `python`, `rust` y `godot`.

`zealakit --version` → `1.0.0-beta.13`

[Todas las guías](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [Trabajar con un agente de IA](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.es-ES.md) · [especificación técnica](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md)

## Install

Necesitas Node.js 22.12 o posterior. Comprueba Node.js con `node --version`. Los ejemplos requieren [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` pide un idioma y muestra los packs ya instalados. Elige los packs que quieres conservar. Setup instala cualquier pack que añadas y quita cualquier pack que desmarques. Puedes seleccionar más de un pack. Vuelve a ejecutar `zealakit setup` para cambiar los packs instalados.

Claude, Codex, DSH, Antigravity y Grok usan un plugin. Instálalo para un host, o instala todos los hosts detectados:

```bash
zealakit plugin install claude
zealakit plugin install
```

Para un agente que no está en esa lista, instala el skill en la carpeta del proyecto:

```bash
zealakit skill install
```

## Quick start

Abre la carpeta del proyecto en el agente.

Pega este prompt:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Hay más prompts en [Plantillas de prompts](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.es-ES.md).

Cuando el agente muestre el plan, apruébalo o pide un cambio. Cuando el agente te dé el comando de inicio, ejecútalo. Para este ejemplo:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` imprime una URL local. Abre esa URL en un navegador.

## Use as AI plugin

Después de `zealakit plugin install`, Claude, Codex, DSH, Antigravity y Grok pueden ejecutar los comandos de etapa `/zlk-*`. Añade la petición en la misma línea. Puedes empezar con:

```text
/zlk-analyze Write the product facts for a todo app
```

| Comando | Qué hace el agente |
| --- | --- |
| `/zlk-analyze` | Escribe el descubrimiento y el análisis de negocio en `docs/product/` |
| `/zlk-plan` | Escribe el plan por fases y se detiene para tu aprobación |
| `/zlk-uxui` | Escribe una especificación UX/UI de texto. Necesita `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Previsualiza el cambio de código, espera aprobación, y luego escribe y comprueba. El agente pregunta antes de usar `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Prepara la especificación de imagen y el plan de recursos. Necesita `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Prepara el storyboard de vídeo. Necesita `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Prepara la hoja de cues de audio. Necesita `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Crea el modelo 3D a partir del análisis y el plan aprobados. Usa un plugin, skill o herramienta 3D existente cuando hay uno. Sugiere Sculta solo cuando no hay ninguno |
| `/zlk-review` | Escribe el informe de revisión |
| `/zlk-workflow` | Ejecuta las etapas seleccionadas desde un análisis compartido |

> Nota para Claude y Codex: Claude usa `/zealakit:analyze` y sigue conservando el nombre anterior `/zealakit:zlk-analyze`. Codex usa `$zlk-analyze` y `$analyze`. Si Codex usa el nombre del plugin, escribe `$zealakit:zlk-analyze` o `$zealakit:analyze`. Si falta un comando, inicia una sesión nueva del agente.

## With the CLI

Empieza en un directorio de trabajo vacío.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

Resultado comprobado: salida `0`, una previsualización titulada `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marcado como auto, y la línea `No files were written.` El directorio de previsualización permanece vacío.

`create` no tiene la opción `--cwd`. Ejecútalo desde el directorio de trabajo que debe recibir el proyecto.

Aplica el mismo plan solo cuando quieras archivos en disco:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

Eso escribe `~/zealakit-preview/my-app/`, incluidos `zealakit.json`, los archivos de código y los archivos de skill para el agente. Omite la instalación de paquetes y el primer commit de git cuando pasas `--no-install` y `--no-git`. Comprueba el éxito con:

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

Recuperación:

| Lo que ves | Qué hacer |
| --- | --- |
| `unknown option '--cwd'` en `create` | Haz `cd` al directorio de trabajo y vuelve a ejecutar `create` |
| La previsualización dice que el destino no está vacío | Elige un nombre de proyecto nuevo, o pasa `--force` solo después de inspeccionar el directorio |
| No se encuentra `zealakit` | Ejecuta `npm install --global zealakit` y luego abre un terminal nuevo |

Siguiente: [seguir una funcionalidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.es-ES.md).

## Agent support

| Superficie | Qué recibe el agente |
| --- | --- |
| Plugin del host | Claude, DSH, Antigravity y Grok cargan los comandos `/zlk-*`. Codex carga las mismas etapas como skills. DSH también carga el cliente MCP. |
| Skill | `.agents/skills/zealakit/` indica al agente que previsualice, espere la aprobación y compruebe. |
| MCP | `mcp --root .` expone 17 herramientas dentro de esa carpeta. |
| CLI | Los mismos comandos, con salida JSON para el paso siguiente. |

El plugin llama al CLI local. No incluye templates, recipes ni el binario de Zealakit. Tú sigues aprobando el plan, la captura y el vídeo.

### SDK & Packs

| Pieza | Qué hace | Cómo lo obtienes |
| --- | --- | --- |
| SDK `@zealakit/zlk-sdk` | Contratos compartidos para rutas, artefactos y satélites | `pnpm add @zealakit/zlk-sdk` |
| Pack de coding | Templates y recipes | `zealakit setup` → `coding` |
| Pack de UX/UI | Especificaciones solo de texto y auditorías | `zealakit setup` → `uxui` |
| Pack multimedia | Especificaciones de imagen, vídeo y audio | `zealakit setup` → `multimedia` |
| Pack 3D | Especificaciones de escena, archivos de construcción de modelos y auditorías de presupuesto | `zealakit setup` → `3d` |

El CLI puede previsualizar y hacer el scaffold cuando falta un pack. Un comando de pack se detiene cuando ese pack falta. Node.js, pnpm y cualquier toolchain del ecosistema permanecen externos.

### MCP

```json
{
  "mcpServers": {
    "zealakit": {
      "command": "zealakit",
      "args": ["mcp", "--root", "."]
    }
  }
}
```

## Commands

| Comando              | Qué hace                                                          |
| -------------------- | ----------------------------------------------------------------- |
| `create`             | Previsualiza o escribe un proyecto a partir de un template        |
| `add`                | Previsualiza o aplica recipes                                     |
| `recipe resolve`     | Busca una recipe compatible para un intent                        |
| `check`              | Comprueba la estructura del proyecto, los skills y las reglas env |
| `setup`              | Muestra los packs instalados y luego añade o quita packs          |
| `plugin install`     | Instala un plugin del host                                        |
| `skill install`      | Escribe el router skill en el proyecto                            |
| `mcp`                | Inicia el servidor MCP limitado a la raíz                         |
| `review`             | Comprueba y registra los entregables de la feature                |
| `workflow --summary` | Imprime el estado de la feature y la siguiente acción             |

Las marcas completas están en la [referencia del CLI](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md). Los templates y las recipes están en [Templates y recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md).

## Configuration

Un proyecto generado registra `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` y `createdAt` en `zealakit.json`. `--no-manifest` omite ese archivo. Los valores predeterminados del CLI se cargan desde el `config.json` del usuario, `./zealakit.config.json` o `--config <file>`. El archivo del usuario vive en `$ZEALAKIT_CONFIG_DIR`, si no en `$XDG_CONFIG_HOME/zealakit`, si no en `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Código | Significado                                            |
| ------ | ------------------------------------------------------ |
| `0`    | Éxito, o el prompt interactivo se canceló              |
| `1`    | Error interno inesperado                               |
| `2`    | Uso no válido                                          |
| `3`    | Fallo de validación, compatibilidad, seguridad o check |

## License

El CLI, los esquemas y los skills incluidos usan [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Los templates y las recipes usan [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). Consulta [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
