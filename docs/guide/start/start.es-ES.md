# Empezar con Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [Guías de usuario](../README.md)

Zealakit crea un proyecto a partir de un template y un conjunto de recipes. Instálalo primero. Luego úsalo con un agente de programación con IA, o ejecuta tú los mismos comandos.

Este checkout documenta `1.0.0-beta.13`. El npm público `zealakit` sigue siendo `1.0.0-beta.12`. Después de instalar, `zealakit --version` muestra qué release tienes. Los comandos de esta página necesitan `1.0.0-beta.13`.

## Decidir si usarlo

Usa Zealakit cuando quieras el mismo scaffold, el mismo conjunto de recipes y las mismas comprobaciones sin conexión en ejecuciones repetidas del agente. Una edición puntual en un repositorio existente puede quedar fuera de Zealakit cuando ese repositorio debe permanecer sin describir por el kit.

| Pieza | Qué hace | Cómo lo obtienes |
| --- | --- | --- |
| CLI `zealakit` | Previsualizar y crear proyectos, añadir recipes, comprobar la estructura, revisar artefactos | `npm install --global zealakit` |
| MCP | Permite que un editor llame a las mismas herramientas de planificación y comprobación por stdio | `zealakit mcp --root .` después de que el CLI esté disponible |
| Skills | Instrucciones breves que un agente puede cargar para el scaffold y la revisión | Incluidas en `skills/`; instálalas con `zealakit skill install` |
| Plugin del host | Permite que Claude, Codex, DSH, Antigravity o Grok carguen los comandos y el servidor MCP de Zealakit | `zealakit plugin install` o `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Contratos compartidos para rutas, artefactos y satélites | Paquete del workspace en este checkout; sin publicar en npm |
| Pack de coding | Templates y recipes | `@zealakit/zlk-pack-coding`, instalado por `zealakit setup`, sin publicar |
| Pack de UX/UI | Especificaciones solo de texto y auditorías | `@zealakit/zlk-pack-uxui`, instalado por `zealakit setup`, sin publicar |
| Pack multimedia | Especificaciones de imagen, vídeo y audio | `@zealakit/zlk-pack-multimedia`, instalado por `zealakit setup`, sin publicar |
| Pack 3D | Especificaciones de escena, archivos de construcción de modelos y auditorías de presupuesto | `@zealakit/zlk-pack-3d`, instalado por `zealakit setup`, sin publicar |

`npm install --global zealakit` instala el CLI. Ejecuta `zealakit setup` para elegir un idioma, revisar los packs ya instalados y conservar, añadir o quitar packs. El CLI puede previsualizar y hacer el scaffold cuando falta un pack. Un comando de pack se detiene cuando ese pack falta. Node.js, pnpm y cualquier toolchain del ecosistema permanecen externos.

Una persona sigue decidiendo la promesa del producto, aprobando una captura o un vídeo y autorizando la publicación.

## Instalar

Necesitas Node.js 22.12 o posterior. Comprueba Node.js con `node --version`.

```bash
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

## Obtener el primer resultado útil

### Con un agente de IA

Abre la carpeta del proyecto nuevo en tu agente de programación con IA.

Pega este prompt:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Cuando el agente muestre el plan, apruébalo o pide un cambio. Cuando el agente te dé el comando de inicio, ejecútalo. Para este ejemplo:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` imprime una URL local. Abre esa URL en un navegador.

Después de `zealakit plugin install`, el host puede ejecutar un comando de etapa. Añade la petición en la misma línea:

```text
/zlk-analyze Write the product facts for a todo app
```

La lista de comandos y los nombres de Claude y Codex están en [Trabajar con un agente de IA](../agents/agents.es-ES.md).

### Con el CLI

Empieza en un directorio de trabajo vacío.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Resultado comprobado: salida `0`, una previsualización titulada `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marcado como auto, y la línea `No files were written.` El directorio de previsualización permanece vacío.

`create` no tiene la opción `--cwd`. Ejecútalo desde el directorio de trabajo que debe recibir el proyecto.

Aplica el mismo plan solo cuando quieras archivos en disco:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

Eso escribe `~/zealakit-preview/contact-preview/`, incluidos `zealakit.json`, los archivos de código y los archivos de skill para el agente. Omite la instalación de paquetes y el primer commit de git cuando pasas `--no-install` y `--no-git`. Comprueba el éxito con:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Recuperación:

| Lo que ves | Qué hacer |
| --- | --- |
| `unknown option '--cwd'` en `create` | Haz `cd` al directorio de trabajo y vuelve a ejecutar `create` |
| La previsualización dice que el destino no está vacío | Elige un nombre de proyecto nuevo, o pasa `--force` solo después de inspeccionar el directorio |
| No se encuentra `zealakit` | Ejecuta `npm install --global zealakit` y luego abre un terminal nuevo |
| `zealakit --version` imprime `1.0.0-beta.12` | El npm público sigue instalando ese release. La elección de packs de `setup`, `plugin install` y `recipe resolve` necesitan `1.0.0-beta.13` |

Siguiente: [seguir una funcionalidad](../feature/feature.es-ES.md).
