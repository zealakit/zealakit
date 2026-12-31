# Contribuir a Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Resolver problemas](../troubleshoot/troubleshoot.es-ES.md)

Esta página sustituye el antiguo `README_DEV.md` de la raíz. La documentación de usuario empieza en el [README](https://github.com/zealakit/zealakit/blob/main/README.md) y las [guías de usuario](../README.md).

## Disposición del repositorio

Este monorepo de pnpm prepara 6 destinos de publicación: `zealakit` en la raíz más `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` y `@zealakit/zlk-pack-3d`. `internal/*` y `packages/cli` permanecen privados.

| Área | Ruta |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Núcleo y API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Templates y recipes | `templates/`, `recipes/` |
| Esquemas | `schema/` |
| Documentación de usuario | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Propiedad de los metadatos

| Dato                                               | Propietario                          |
| -------------------------------------------------- | ------------------------------------ |
| Ámbitos, categorías, frameworks de UI, ecosistemas | `internal/core/src/constants/`       |
| Registro de templates y recipes                    | `packages/pack-coding/ecosystems/`   |
| Consultas `info --json`                            | `internal/core/src/info/`            |
| Comprobaciones de conformidad                      | `internal/core/src/project/check.ts` |
| Marcas del CLI y metadatos del paquete             | `packages/cli/src/`                  |

`zealakit info --json` lee el registro en vivo. Los filtros no válidos salen con `2`. Este checkout informa la versión de esquema `5`, 31 templates y 96 recipes.

## Documentación y empaquetado

Las páginas públicas de overview viven en `docs/overview/`. `pnpm docs:check` valida esa unidad de overview y sus traducciones. El tarball de la raíz envía `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` y `skills/`. No envía notas del mantenedor.

Los skills compartidos viven en `recipes/_shared/`. Ejecuta `pnpm sync:skills` después de editarlos. `pnpm check:skills` verifica la paridad.

Los requisitos de beta.13 están en el [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md). Los contratos están en la [especificación técnica](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md).

## Editor y comprobaciones

Usa Oxlint y Oxfmt. Las comprobaciones con tipos se ejecutan con `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

Los pasos de release permanecen en la [guía de release](../release/release.es-ES.md). La publicación necesita una autorización aparte. Esta página no la autoriza.
