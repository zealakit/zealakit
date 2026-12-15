# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` exécute un serveur [Model Context Protocol](https://modelcontextprotocol.io) sur stdio afin que les agents de codage puissent planifier, créer, mettre à jour et vérifier des projets via des appels structurés et validés au lieu de deviner les drapeaux CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
```

Enregistrez-le, par exemple dans Claude Code (`.mcp.json`) ou Cursor (`.cursor/mcp.json`) :

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | non | Métadonnées avec les mêmes filtres que `zealakit info` |
| `plan` | non | Fichiers, paquets, vérifications et blocages pour un nouveau projet |
| `create` | oui | Nécessite `confirm: true` ; refuse une cible non vide |
| `plan_stack` | non | Simulation multi-app `monorepo` (workspace Node) ou `polyrepo` (dépôts frères multi-écosystèmes) |
| `create_stack` | oui | Nécessite `confirm: true` ; crée un workspace `monorepo` ou des dépôts frères `polyrepo` dans `--root` |
| `add` | uniquement si `dryRun: false` | Ajoute des recettes à un projet ; les conflits sont signalés, jamais écrasés silencieusement |
| `check` | uniquement si `fix: true` | Vérification de conformité structure/manifeste/compétences (`schema/check.schema.json`) |
| `doctor` | non | Bilan de santé du projet (`zealakit.project.check()`) ; le CLI `zealakit doctor` ajoute les vérifications de la chaîne d'outils |
| `outdated` | non | Compare les plages de dépendances du projet avec le kit actuel |
| `list_tools`, `tool_guide` | non | Parcourt les outils externes Lighthouse sélectionnés et les guides d'installation/flux de travail |
| `upgrade_tools` | non | Vérifie les versions upstream via le cache TTL (`3`/`7`/`30`j) avec repli hors ligne |
| `list_skills` | non | Liste les compétences progressives (`design-patterns`, `system-design`) et leur statut d'installation |
| `add_skill`, `upgrade_skills` | uniquement si `dryRun: false` | Prévisualise ou installe/met à niveau les compétences progressives gérées par Zealakit sans toucher aux compétences externes |

Règles : chaque chemin est relatif à `--root` et résolu en suivant les liens symboliques — tout ce qui s'en échappe est refusé. stdout transporte uniquement les messages du protocole. Le serveur est implémenté directement sur JSON-RPC/stdio (sans dépendance SDK) au-dessus de `zealakit/api`.
