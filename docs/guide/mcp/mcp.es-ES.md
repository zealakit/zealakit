# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ejecuta un servidor [Model Context Protocol](https://modelcontextprotocol.io) sobre stdio para que los agentes de programación puedan planificar, crear, actualizar y verificar proyectos con llamadas estructuradas y validadas en lugar de adivinar flags del CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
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
| `create` | sí | Requiere `confirm: true`; rechaza un destino no vacío |
| `plan_stack` | no | Simulación multi-app `monorepo` (workspace de Node) o `polyrepo` (repos hermanos multiecosistema) |
| `create_stack` | sí | Requiere `confirm: true`; crea un workspace `monorepo` o repos hermanos `polyrepo` dentro de `--root` |
| `add` | solo con `dryRun: false` | Añade recetas a un proyecto; los conflictos se informan y nunca se sobrescriben en silencio |
| `check` | solo con `fix: true` | Comprobación de cumplimiento estructural/manifiesto/skills (`schema/check.schema.json`) |
| `doctor` | no | Comprobación de salud del proyecto (`zealakit.project.check()`); el CLI `zealakit doctor` añade comprobaciones del toolchain |
| `outdated` | no | Compara los rangos de dependencias del proyecto con el kit actual |
| `list_tools`, `tool_guide` | no | Explora herramientas externas seleccionadas de Lighthouse y guías de configuración/flujo |
| `upgrade_tools` | no | Comprueba lanzamientos upstream usando caché TTL (`3`/`7`/`30`d) con respaldo sin conexión |
| `list_skills` | no | Lista skills progresivas (`design-patterns`, `system-design`) y su estado de instalación |
| `add_skill`, `upgrade_skills` | solo con `dryRun: false` | Previsualiza o instala/actualiza skills progresivas gestionadas por Zealakit sin tocar skills externas |

Reglas: cada ruta es relativa a `--root` y se resuelve siguiendo enlaces simbólicos — cualquier ruta que escape se rechaza. stdout solo transporta mensajes del protocolo. El servidor está implementado directamente sobre JSON-RPC/stdio (sin dependencia de SDK) encima de `zealakit/api`.
