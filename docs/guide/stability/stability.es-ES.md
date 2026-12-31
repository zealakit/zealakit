# Contrato de estabilidad (borrador)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit está en beta (`v1.0.0-beta.13`). Esta página enumera lo que el contrato estable `1.0.0` pretende conservar y las pruebas que fijan cada elemento hoy. Cualquier cambio incompatible requiere una entrada **Breaking** en `CHANGELOG.md` en el mismo PR.

## Contratos cubiertos

| Contrato | Fijado por | Vía de actualización |
| --- | --- | --- |
| Comandos y marcas del CLI (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Códigos de salida (`0` ok · `1` interno · `2` uso · `3` fallo de validación/seguridad/check) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `*-beta4` / `*-beta6` | Los campos aditivos están bien; una forma nueva necesita `schemaVersion: 2` |
| Sobres JSON (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Los campos aditivos están bien; eliminar o renombrar campos obligatorios es incompatible |
| Manifiesto de stack (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | Los manifiestos v1 siguen siendo legibles |
| API programática (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` **no** tiene promesa de estabilidad |
| Servidor MCP (`zealakit mcp` — 17 herramientas) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Las herramientas nuevas son aditivas; renombrar o eliminar es incompatible |
| Ids de ecosistema (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | Los ecosistemas nuevos son aditivos |
| Compatibilidad con proyectos de betas anteriores (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Nunca regeneres fixtures para ocultar una rotura |

Los esquemas validan cada _sobre_ de salida (claves obligatorias, enumeraciones, tipos); las cargas de metadatos de `info` pueden crecer de forma aditiva.

## Reglas

1. **Lo aditivo es libre:** Los comandos, marcas, campos JSON opcionales, recipes y templates nuevos no necesitan un cambio de contrato.
2. **Lo incompatible necesita una nota:** Eliminar o renombrar un comando, marca, campo obligatorio, código de salida o campo de manifiesto requiere una entrada **Breaking** en `CHANGELOG.md` más instantáneas/esquemas actualizados.
3. **Deprecar primero:** Imprime una advertencia y documenta los comandos/marcas deprecados durante al menos un prerelease antes de eliminarlos.
4. **El código generado no está fijado:** Los _contenidos_ de templates y recipes evolucionan entre releases; compara con `zealakit outdated` / `zealakit add`.

## Eliminado / Deprecado / Experimental

- **Eliminado (`1.0.0-beta.6`):** Subsistema Project Discovery (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, campos de `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) y la forma raíz `zealakit [name] -t ... -w ...` (sale con `2`, apuntando a `zealakit create`). `zealakit --info` sigue siendo un alias de `zealakit info`.
- **Eliminado (giro de Product Factory):** alias `brainstorm` / `analytic` (salen con `2`, apuntando a `zealakit analyze --focus brd|prd`).
- **Actualmente deprecado:** Ninguno.
- **Experimental:** Ninguno (`gpui-app` opcional sigue GPUI previa a 1.0; `bloom` sigue `~0.4.16`).
