# Trabajar con un agente de IA

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Recorrido de la funcionalidad](../feature/feature.es-ES.md)

Instala el CLI primero, como se describe en [Empezar](../../overview/overview.es-ES.md#install). Da al agente la ruta del proyecto, el id de la funcionalidad y el siguiente comando. Pega el repositorio entero solo cuando un traspaso breve no baste. Pide el paquete completo del flujo de trabajo solo cuando el resumen esté bloqueado u omita una referencia que necesitas.

## Usar como plugin de IA

Claude, Codex, DSH, Antigravity y Grok usan un plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

Para un agente que no está en esa lista, instala el skill en la carpeta del proyecto:

```bash
zealakit skill install
```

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

Tú sigues decidiendo el producto, aprobando el plan y revisando cualquier captura o vídeo.

## Resumen compacto

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

El resumen JSON comprobado de Contact Desk se mantuvo por debajo del presupuesto de 4096 bytes, incluida la nueva línea final. La implementación limita el resumen serializado a 4096 bytes UTF-8. Cuando un campo no cabe, el resumen incrementa `omittedCount` y omite referencias, rutas de evidencia o diagnósticos. Conserva el estado y la acción siguiente cuando esos aún caben.

`workflow --feature F-EXPORT --json` sin `--summary` sale con `2` y pide ambas marcas.

Forma ilustrativa, no un paquete completo:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` puede ser `pending`, `stale`, `verified`, `ready` o `blocked`. `blocked` significa que el flujo de trabajo se detuvo, también cuando falta un pack obligatorio. Un artefacto stale es un problema de revisión, no una prueba de que el propio resumen no se ejecutó.

## Prompt reutilizable

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Ámbito del recipe

`recipe resolve fetch-client` puede elegir `axios` para un template de cliente compatible. `recipe resolve relational-storage` puede elegir `drizzle-orm` para un template de servidor o híbrido compatible, y sigue informando trabajo manual de base de datos. Ningún resultado significa que todos los templates admitan ese recipe. Previsualiza con `add <recipe> --dry-run` y lee las razones de rechazo antes de aplicar nada.

Siguiente: [comprobar entregables](../deliverables/deliverables.es-ES.md).
