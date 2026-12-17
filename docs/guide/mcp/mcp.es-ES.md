# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ejecuta un servidor [Model Context Protocol](https://modelcontextprotocol.io) sobre stdio para que los agentes de programación puedan planificar, crear, actualizar y verificar proyectos con llamadas estructuradas y validadas en lugar de adivinar flags del CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Regístralo, por ejemplo en Claude Code (`.mcp.json`) o Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | no | Metadatos con los mismos filtros que `zealakit info` |
| `plan` | no | Archivos, paquetes, comprobaciones y bloqueos para un nuevo proyecto |
| `create` | sí | Requiere `confirm: true` y `planToken` de `plan`; rechaza un destino no vacío |
| `plan_stack` | no | Simulación multi-app `monorepo` (workspace de Node) o `polyrepo` (repos hermanos multiecosistema) |
| `create_stack` | sí | Requiere `confirm: true` y `planToken` de `plan_stack`; crea un workspace `monorepo` o repos hermanos `polyrepo` dentro de `--root` |
| `add` | solo con `dryRun: false` | Añade recetas a un proyecto (`dryRun: false` requiere `planToken`); los conflictos se informan y nunca se sobrescriben en silencio |
| `check` | solo con `fix: true` | Comprobación de cumplimiento estructural/manifiesto/skills (`schema/check.schema.json`) |
| `doctor` | no | Comprobación de salud del proyecto (`zealakit.project.check()`); el CLI `zealakit doctor` añade comprobaciones del toolchain |
| `outdated` | no | Compara los rangos de dependencias del proyecto con el kit actual |
| `list_tools`, `tool_guide` | no | Herramientas externas Lighthouse opcionales y de solo lectura (omite búsquedas proactivas si ya existe un plugin/skill/CLI equivalente; `tool_guide` acepta `localDir?`, ejecuta un control de seguridad previo sin conexión con marcado de datos no confiables y nunca instala automáticamente) |
| `upgrade_tools` | no | Comprueba lanzamientos upstream usando caché TTL (`3`/`7`/`30`d); sin conexión por defecto en MCP salvo que se pase `--allow-network` |
| `list_skills` | no | Lista skills progresivas (`design-patterns`, `system-design`) y su estado de instalación |
| `add_skill`, `upgrade_skills` | solo con `dryRun: false` | Previsualiza o instala/actualiza skills progresivas gestionadas por Zealakit (`dryRun: false` requiere `planToken`) sin tocar skills externas |
| `audit_skills` | no | Auditoría de seguridad estática sin conexión sobre skills/docs de agentes del workspace o un directorio de skill independiente dentro de `--root` |

Reglas: cada ruta es relativa a `--root` y se resuelve siguiendo enlaces simbólicos — cualquier ruta que escape se rechaza. Las herramientas de escritura (`create`, `create_stack`, `add`, `add_skill`, `upgrade_skills`) exigen un `planToken` emitido por una simulación previa, y las salidas del workspace o externas incluyen aviso de datos no confiables. Usa `--read-only` para desactivar escrituras, `--allow-network` para permitir consultas en `upgrade_tools` y `--allow-destructive` para habilitar `overwriteFiles`/`force`. stdout solo transporta mensajes del protocolo. El servidor está implementado directamente sobre JSON-RPC/stdio (sin dependencia de SDK) encima de `zealakit/api`.
