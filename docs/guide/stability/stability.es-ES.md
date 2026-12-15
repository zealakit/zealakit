# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit sigue en beta: nada aquí es definitivo y no hay ninguna versión estable planificada en este ciclo. Esta página enumera lo que una futura versión estable pretende mantener y las pruebas que fijan cada elemento **hoy**. Hasta entonces, el contrato puede cambiar — pero solo de forma deliberada: un cambio que rompa una prueba de contrato necesita una entrada **Breaking** en `CHANGELOG.md` en el mismo pull request.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| Comandos y flags del CLI (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` compara cada `--help` con `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` y revisar el diff |
| Códigos de salida `0` ok · `1` interno · `2` uso · `3` fallo de validación/comprobación | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `tests/fixtures/projects/*-beta4` y `*-beta6` | Los campos nuevos son aditivos; una forma diferente necesita `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Los campos aditivos están bien; eliminar/renombrar un campo obligatorio es incompatible |
| API programática: `@zealakit/core` y `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` bloquea las exportaciones en tiempo de ejecución | `./internal` **no** tiene promesa de estabilidad |
| `zealakit.json` para stacks, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`); `recipe.json` (`schema/recipe.schema.json`); `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Los manifiestos de proyecto v1 siguen siendo legibles; v2 solo aparece en la raíz de un stack |
| Nombres de herramientas MCP y protocolo de enlace (`zealakit mcp` — 10 herramientas incl. `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Las herramientas nuevas son aditivas; renombrar/eliminar una es incompatible |
| Tipos y runtime de `zealakit/api` en el tarball empaquetado | `pnpm test:pack` (lo ejecuta y comprueba los tipos) | — |
| Ids de ecosistema (`node`, `go`, `python`) en `zealakit.json`, `info --ecosystem` y los esquemas | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | Los ecosistemas nuevos son aditivos |
| Ruta de actualización: los proyectos creados con una beta anterior siguen funcionando con `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | Regenera fixtures solo para añadir una nueva beta, nunca para ocultar una ruptura |

Los esquemas validan el _envoltorio_ de cada salida (claves obligatorias, enumeraciones, tipos). Los campos dentro de las cargas de metadatos de `info` pueden crecer.

## Rules

1. **Lo aditivo es libre.** Nuevos comandos, flags, campos JSON opcionales, recetas y plantillas no necesitan cambios en el contrato.
2. **Lo incompatible necesita una nota.** Eliminar o renombrar un comando, flag, campo JSON obligatorio, código de salida o campo de `zealakit.json` requiere una entrada "Breaking" en `CHANGELOG.md` y snapshots/esquemas actualizados en el mismo cambio.
3. **Deprecar antes de eliminar.** Un comando o flag deprecado imprime una advertencia y se documenta como deprecado durante al menos una beta antes de eliminarse.
4. **El proyecto generado no está cubierto.** El _contenido_ de plantillas y recetas cambia entre versiones; usa `zealakit outdated` / `zealakit add` para ver y aplicar diferencias.

## Removed

- **Subsistema Project Discovery (`1.0.0-beta.6`):** eliminados `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, campos de `INFO_SCHEMA_VERSION` 4 (`projectTypes`, `capabilities`, `discovery`) y `ZealakitApiError`.
- `zealakit [name] -t … -w …` (la forma raíz de scaffolding) — eliminada; sale con `2` apuntando a `zealakit create`. `zealakit --info` sigue siendo un alias de `zealakit info`.

## Currently deprecated

Nada.

## Experimental

Nada está marcado como experimental en este momento.
