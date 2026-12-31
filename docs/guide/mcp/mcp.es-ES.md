# Servidor MCP

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ejecuta un servidor [Model Context Protocol](https://modelcontextprotocol.io) confinado a la raíz por stdio JSON-RPC (sin dependencia de SDK, construido sobre `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Regístralo en `.mcp.json` (Claude Code) o `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Herramientas (17)

| Herramienta | ¿Escribe? | Propósito |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | no | Metadatos del catálogo con los mismos filtros que `zealakit info` |
| `plan` | no | Previsualiza archivos, paquetes, bloqueos y emite `planToken` |
| `create` | sí | Crea el proyecto (requiere `confirm: true` + `planToken`; rechaza un destino no vacío) |
| `plan_stack` | no | Previsualiza un stack multiaplicación `monorepo` o `polyrepo` y emite `planToken` |
| `create_stack` | sí | Crea el stack dentro de `--root` (requiere `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | Previsualiza o añade recipes (`planToken` obligatorio al aplicar; conserva los archivos editados) |
| `check` | `fix: true` | Auditoría de conformidad de estructura/manifiesto/skill sin conexión (`schema/check.schema.json`) |
| `doctor` | no | Comprobación de salud del proyecto (el `doctor` del CLI añade sondeos de toolchain) |
| `outdated` | no | Compara los rangos de dependencia declarados con el kit actual |
| `list_tools`, `tool_guide` | no | Herramientas externas de Lighthouse de solo lectura (`tool_guide` ejecuta la puerta de seguridad previa a la instalación sin conexión) |
| `upgrade_tools` | no | Comprueba releases aguas arriba mediante caché TTL (`3`/`7`/`30`d); sin conexión salvo `--allow-network` |
| `list_skills` | no | Lista los 8 skills progresivos y el estado de instalación |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Previsualiza o instala/actualiza los skills progresivos gestionados por Zealakit (`planToken` obligatorio) |
| `audit_skills` | no | Auditoría de seguridad estática sin conexión de los skills del workspace y la documentación del agente |

## Reglas de seguridad

- Cada ruta se resuelve relativa a `--root` siguiendo los enlaces simbólicos; las salidas se rechazan.
- Todas las llamadas que mutan (`create`, `create_stack`, `add`, `check` con `fix: true`, `add_skill`, `upgrade_skills`) requieren un `planToken` emitido por el servidor en un dry run previo.
- Las respuestas que contienen contenido del workspace o externo llevan el encuadre de nivel superior `untrustedDataNotice`.
- `--allow-destructive` desbloquea `overwriteFiles` / `force`; stdout solo lleva mensajes de protocolo.
