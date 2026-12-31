# Comprobar entregables

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Traspaso al agente](../agents/agents.es-ES.md)

Los archivos generados no son evidencia revisada. Una comprobación escribe `docs/product/evidence/<id>.json`. La aceptación escribe `docs/product/evidence/<id>.accepted.json` y actualiza los digest en `docs/product/artifacts.json`.

## Inicializar y comprobar

El proyecto necesita `docs/product/context.json` y un id de funcionalidad de ese archivo.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run imprime el inventario y no escribe nada. La forma de escritura crea `docs/product/artifacts.json` cuando falta. Si el inventario ya existe y no cubre la funcionalidad, la inicialización sale con `3` y `Artifact inventory does not include feature <id>.` y no escribe nada.

`--check-artifacts` escribe la evidencia técnica actual. Los resultados que faltan permanecen `pending`. El comando sale con `3` mientras alguna comprobación no sea `pass`.

## Aceptar, resultados stale y revisión creativa

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

Registra solo después de que la comprobación correspondiente pase para los bytes actuales. Registrar `app` antes de una comprobación superada sale con `3` y `Current evidence is missing, stale or incomplete.`

Un artefacto aceptado pasa a `stale` cuando cambian sus entradas, incluidos `kind`, `path`, las entradas de la funcionalidad o un digest aguas arriba. Pasa a `review-required` cuando cambian los bytes de salida. Vuelve a ejecutar la comprobación, inspecciona el nuevo resultado y registra de nuevo.

Los artefactos de captura, vídeo y escena necesitan una decisión humana:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

No dejes que un agente añada `--approve-creative`. Revisa primero la imagen o la grabación. Los estados del CLI son `pending`, `stale`, `review-required` y `verified`. No hay un estado aparte de pendiente de revisión.

## Falta la captura, el vídeo o el CSV

| Resultado que falta | Qué hacer |
| --- | --- |
| `dist/index.html` | Construye la app y luego vuelve a comprobar `app` |
| Guía o página de lanzamiento | Escribe la etiqueta de la funcionalidad publicada en ese archivo y luego vuelve a comprobar |
| `docs/launch/export.png` | Captura la UI real y guarda ese PNG, luego comprueba `screenshot` |
| `docs/launch/export.webm` | Graba un clip de 5–30 segundos de la exportación y luego comprueba `demo` |
| CSV | Ejecuta la exportación de la app y compara el archivo descargado con los contactos esperados, incluido el nombre con acento y la coma en la empresa |

Una comprobación pendiente es la acción siguiente. No es una revisión superada.

Siguiente: [resolver problemas](../troubleshoot/troubleshoot.es-ES.md).
