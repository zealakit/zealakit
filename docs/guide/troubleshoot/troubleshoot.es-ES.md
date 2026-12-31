# Resolver problemas y contribuir

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [Entregables](../deliverables/deliverables.es-ES.md)

| Síntoma | Causa probable | Siguiente comando |
| --- | --- | --- |
| `satellite_missing` y salida `3` | El pack no está instalado junto al CLI ni en el almacén de herramientas del usuario | Lee el diagnóstico, luego ejecuta `zealakit setup` y conserva ese pack. Los paquetes de pack de beta.13 siguen sin publicar en npm |
| `Choose a project root with a valid zealakit.json.` | El comando se ejecutó fuera del proyecto generado | Haz `cd` al proyecto, o pasa `--cwd` en los comandos que lo aceptan |
| `Provide a readable docs/product/context.json` | Los comandos de funcionalidad se ejecutaron antes de que existiera el contexto de producto | Copia o escribe `docs/product/context.json` y luego reintenta |
| `No artifacts match that feature ID.` | El id no está en el inventario ni en el contexto | Lee `features` en `docs/product/context.json` y usa ese id |
| Estado de artefacto `stale` | Cambiaron las entradas, `kind`, `path` o un artefacto aguas arriba | `review --check-artifacts --feature F-EXPORT`, inspecciona y luego registra de nuevo |
| `create` informa `unknown option '--cwd'` | `create` usa el directorio actual | Haz `cd` primero al directorio de trabajo |
| El CLI publicado no tiene `recipe resolve` o `plugin install` | npm `latest` sigue siendo `1.0.0-beta.12` | Comprueba `zealakit --version`. Estos comandos necesitan `1.0.0-beta.13` |

La preparación para quien contribuye, la disposición del repositorio y las comprobaciones del mantenedor se movieron a [Contribuir](../contributing/contributing.es-ES.md).
