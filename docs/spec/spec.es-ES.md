# Especificación técnica de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** `1.0.0-beta.13` sin publicar. Los resultados de negocio están en los [requisitos de negocio](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md).

Zealakit está hecho para apoyar a un agente de programación con IA. El agente lee los datos del proyecto, previsualiza un cambio, espera tu aprobación, escribe los archivos y comprueba el resultado. El CLI, el plugin del host, el skill y el servidor MCP son las formas en que ese agente llega al mismo motor local. También puedes ejecutar el CLI tú mismo.

Esta página describe lo que el checkout actual puede hacer. El paquete npm publicado es `1.0.0-beta.12`. Ese paquete no incluye la instalación del plugin ni los comandos de producto de más abajo. Construye este checkout antes de usar esas funciones. El recorrido está en [Seguir una funcionalidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.es-ES.md). El traspaso al agente está en [Trabajar con un agente de IA](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.es-ES.md).

## Cómo se apoya al agente

| Superficie | Quién la usa | Qué le da al agente |
| --- | --- | --- |
| Plugin del host | Claude, Codex, DSH, Antigravity o Grok | Una instalación local que apunta el host al CLI y al servidor MCP de Zealakit |
| Skill | Un agente fuera de esa lista de hosts, o un proyecto que necesita el skill enrutador | Instrucciones en `.agents/skills/zealakit/` para previsualizar, aprobar, crear y comprobar |
| Servidor MCP | Un editor que puede llamar herramientas | 17 herramientas confinadas a la raíz para planificar, crear, añadir y comprobar |
| CLI | El agente o tú | Los mismos comandos, incluida la salida JSON para el siguiente paso |

El plugin no empaqueta templates, recipes ni el binario de Zealakit. Llama al comando local `zealakit`. El agente sigue previsualizando las escrituras, pidiendo aprobación y deteniéndose cuando falta un pack. Tú sigues aprobando el plan, la captura de pantalla y el vídeo.

## Instalar packs

`npm install --global zealakit` instala el CLI. `zealakit setup` pide inglés o vietnamita, muestra los packs ya instalados y conserva los packs que selecciones. Instala un pack seleccionado que falte y quita un pack desmarcado que setup haya instalado. Los ids de pack son `coding`, `uxui`, `multimedia` y `3d`. `zealakit setup --all` conserva todos los packs. `zealakit setup --packs coding,uxui` conserva esa lista. `zealakit setup --packs none` quita todos los packs que setup haya instalado.

## Instalar el plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` muestra si cada host admitido está presente. `plugin install <host>` instala un host. `plugin install` sin host instala todos los hosts detectados. Los hosts admitidos son `claude`, `codex`, `dsh`, `antigravity` y `grok`. Los alias `claude-code`, `deepseek` y `agy` seleccionan los mismos hosts.

| Host | Qué conecta el plugin instalado |
| --- | --- |
| `claude` | El servidor MCP, 10 comandos `/zlk-*` y los mismos comandos sin el prefijo `zlk-` |
| `codex` | El servidor MCP, un skill breve de Zealakit, los skills de comando `/zlk-*` y los mismos skills de comando sin el prefijo `zlk-` |
| `antigravity` | La configuración MCP, un skill breve de Zealakit y los skills de comando `/zlk-*` copiados al instalar |
| `dsh` | El cliente MCP que inicia `zealakit mcp --root .`, y los 10 comandos `/zlk-*` |
| `grok` | El servidor MCP y los comandos `/zlk-*` copiados al instalar |

`--dry-run` imprime el plan y no cambia nada. `--force` reinstala un plugin que ya está presente. `--profile <name>` selecciona un perfil de DSH. Sin `--profile`, la instalación de DSH usa todos los perfiles existentes, o `web` cuando no existe ningún perfil. Un host desconocido sale con `2`. Un comando de host ausente, o una instalación de host fallida, sale con `3`.

Los plugins de Claude y Grok no envían un skill de Zealakit. Codex y Antigravity envían un skill breve de Zealakit que indica al agente que use el CLI y el servidor MCP locales. La instalación de DSH activa ese cliente MCP y registra los 10 comandos `/zlk-*`. El skill enrutador completo viene de `zealakit skill install`. DSH lee ese skill desde la carpeta `.agents/skills` del proyecto.

## Skill y MCP para otros agentes

Para un agente que no está en la lista de plugins, instala el skill enrutador en el proyecto:

```bash
zealakit skill install
```

Ese comando escribe `.agents/skills/zealakit/SKILL.md`, `reference.md` y `manifest.json`. El skill indica al agente que previsualice antes de escribir, espere en la puerta de aprobación y evite instalar un pack que falte. Un proyecto creado también recibe sus propios skills de estructura, como `project-structure`, `reactjs` y `solid` en `vite-react`. Esos skills del scaffold describen dónde van los archivos después de `create`. Están separados del skill enrutador.

Un editor puede llamar al mismo motor por MCP:

```bash
zealakit mcp --root .
```

El servidor permanece dentro de `--root`. Las herramientas de escritura requieren un `planToken` de una previsualización previa. `create` y `create_stack` también requieren `confirm: true`. `--read-only` desactiva las herramientas de escritura. Los detalles están en la [guía de MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md).

## Comandos que el agente o tú podéis ejecutar

| Comando | Qué hace | Qué escribe |
| --- | --- | --- |
| `zealakit create` | Crea un proyecto desde un template | Archivos del proyecto después de que confirmes o pases `-y` |
| `zealakit recipe resolve <intent>` | Encuentra un recipe compatible para una intención | Nada |
| `zealakit add <recipe> --dry-run` | Previsualiza el cambio del recipe | Nada |
| `zealakit review --init-artifacts <id>` | Crea la lista predeterminada de entregables de una funcionalidad | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Ejecuta las comprobaciones integradas de esa funcionalidad | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Acepta una comprobación superada para los archivos actuales | Evidencia aceptada y los digest del inventario |
| `zealakit workflow --summary --feature <id>` | Imprime el estado y la acción siguiente | Nada |

`zealakit add <recipe>` aplica el recipe previsualizado. `--dry-run` con `--init-artifacts` lista las rutas predeterminadas y no escribe nada. `--summary` y `--feature` son obligatorios juntos. El agente debe seguir `nextAction` y abrir solo el archivo o skill referenciado.

## Guardar los datos del producto

Pon los datos aprobados en `docs/product/context.json`. Zealakit lee este archivo. No crea el archivo por ti. La muestra de Contact Desk es `tests/fixtures/product-factory/contact-desk/context.json`.

El archivo sigue [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Campo                | Regla                                |
| -------------------- | ----------------------------------- |
| `schemaVersion`      | `1`                                 |
| `productId`          | Texto obligatorio, hasta 64 caracteres  |
| `audience`           | Texto obligatorio, hasta 512 caracteres |
| `brand.primaryColor` | `#RRGGBB`                           |
| `brand.voice`        | Texto obligatorio, hasta 512 caracteres |
| `terminology`        | Hasta 32 pares de término y definición  |
| `features`           | De 1 a 100 funcionalidades con IDs únicos   |

Cada funcionalidad tiene `id`, `label`, `status` y `acceptance`. `status` es `proposed` o `released`. Usa un ID estable como `F-EXPORT`. El archivo debe permanecer dentro del proyecto y ocupar como máximo 256 KiB.

Un comando que necesita este archivo sale con `3` cuando el archivo falta, no se puede leer, no es válido o no contiene el ID de funcionalidad solicitado. `zealakit workflow` sin `--summary` sigue ejecutándose cuando el archivo no está.

## Elegir un recipe

Ejecuta esto dentro de un proyecto que tenga `zealakit.json`:

```bash
zealakit recipe resolve fetch-client --json
```

En `vite-react`, el resultado comprobado elige `axios` y te indica que lo previsualices:

```bash
zealakit add axios --dry-run
```

`fetch-client` es una intención, no un ID de recipe. En el mismo proyecto `vite-react`, `relational-storage` rechaza `drizzle-orm` porque ese recipe no admite un template de cliente. Resolve no instala ni aplica el recipe. Un recipe coincidente establece `chosenId`. Varias coincidencias dejan `chosenId` como `null` hasta que elijas una. Una intención desconocida sale con `0` y `chosenId` establecido en `null`, así que lee `nextAction`. Una carpeta sin un `zealakit.json` válido sale con `3`.

Un recipe coincidente permanece `pending`. Resolve no lo marca como verificado.

## Comprobar los entregables

El proyecto necesita `docs/product/context.json` y un ID de funcionalidad de ese archivo.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

La lista predeterminada para una funcionalidad es:

| ID           | Tipo         | Ruta                      | Depende de     |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init conserva un inventario que ya existe. Si ese inventario no tiene una entrada para la funcionalidad solicitada, init sale con `3` y no escribe nada. Dry-run usa la misma comprobación. El inventario sigue [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) y también puede contener una entrada `scene`.

`--check-artifacts` escribe el resultado de la comprobación actual y sale con `3` mientras alguna comprobación no sea `pass`. Los archivos que faltan permanecen `pending`.

| Tipo            | Comprobación integrada                                                   |
| --------------- | ---------------------------------------------------------------- |
| `app`           | El archivo de entrada se puede leer y existen sus archivos de bundle locales      |
| `guide`, `page` | El archivo contiene la etiqueta exacta de la funcionalidad publicada               |
| `screenshot`    | El archivo es un PNG que se puede decodificar                            |
| `video`         | El archivo es un WebM que se puede decodificar y dura de 5 a 30 segundos |
| `scene`         | El archivo de escena supera la especificación de escena y los presupuestos de recursos  |

Las comprobaciones de captura y vídeo necesitan FFmpeg y ffprobe. Sin esas herramientas, la comprobación de medios permanece `pending`. Zealakit no compara el CSV exportado. Tú comparas ese archivo.

Acepta un resultado superado solo después de que la comprobación coincida con los archivos actuales:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` y `page` usan `--record-artifact` sin `--approve-creative`. La captura, el vídeo y la escena necesitan `--approve-creative` después de que revises el archivo. El agente debe preguntarte antes de usar esa marca. Registrar antes de una comprobación superada sale con `3` y `Current evidence is missing, stale or incomplete.`

| Estado | Significado |
| --- | --- |
| `pending` | El resultado falta, o aún no se ha aceptado |
| `stale` | Una entrada cambió después de la aceptación, incluida la etiqueta de la funcionalidad, los campos de marca, el tipo, la ruta o una dependencia |
| `review-required` | El archivo de salida cambió después de la aceptación |
| `verified` | Los archivos actuales coinciden con la comprobación aceptada |

Zealakit conserva un archivo editado. No reconstruye la app, no escribe la guía y no obtiene la captura de pantalla ni la demo.

## Reanudar con un resumen breve

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

El resumen sigue [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). Informa `status`, `nextAction`, `refs` locales y los archivos de evidencia existentes. Sin `--json`, imprime el estado, la primera referencia y la acción siguiente. Este es el traspaso que el agente lee antes de cargar un paquete más grande.

| Estado     | Significado                                                    |
| ---------- | ---------------------------------------------------------- |
| `blocked`  | El contexto falta o no es válido, o el flujo de trabajo se detuvo |
| `stale`    | Un entregable está `stale` o `review-required`              |
| `pending`  | Un entregable aún necesita trabajo o aceptación               |
| `verified` | Todos los entregables de esa funcionalidad están verificados             |
| `ready`    | Esa funcionalidad aún no tiene registros de entregables                |

Si falta `docs/product/context.json`, devuelve `blocked` y sale con `3`. Un resumen pendiente puede salir con `0`. El JSON se mantiene dentro de 4096 bytes UTF-8, incluida la nueva línea final. Si el resumen debe omitir una referencia, incrementa `omittedCount`. El resumen no crea archivos, no reconstruye la app y no aprueba una captura ni un vídeo.

## Recorrer una funcionalidad

1. Conecta el agente con un plugin, el skill o MCP.
2. Crea o abre el proyecto, y luego escribe `docs/product/context.json` con la funcionalidad aprobada.
3. Ejecuta `zealakit workflow --summary --feature F-EXPORT --json` y sigue `nextAction`.
4. Previsualiza y crea la lista de entregables con `review --init-artifacts`.
5. Construye la app, escribe la guía y la página de lanzamiento, y obtiene la captura de pantalla y la demo.
6. Ejecuta `review --check-artifacts --feature F-EXPORT`, y luego registra cada entregable superado.
7. Compara tú el CSV exportado con los contactos esperados.
8. Después de un cambio de nombre o de archivo, vuelve a comprobar y registrar los entregables afectados.

## Límites actuales

Zealakit apoya al agente de programación con una disposición de proyecto, datos aprobados, un siguiente paso breve y comprobaciones sin conexión. El agente o tú seguís implementando el producto, capturando los medios, aprobando archivos creativos y publicando el resultado. Zealakit no aloja un modelo y no publica el producto.
