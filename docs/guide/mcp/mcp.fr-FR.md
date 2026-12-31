# Serveur MCP

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` exécute un serveur [Model Context Protocol](https://modelcontextprotocol.io) confiné à la racine via stdio JSON-RPC (sans dépendance SDK, construit sur `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Enregistrez dans `.mcp.json` (Claude Code) ou `.cursor/mcp.json` (Cursor) :

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Outils (17)

| Outil | Écrit ? | Objectif |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | non | Métadonnées du catalogue avec les mêmes filtres que `zealakit info` |
| `plan` | non | Prévisualise les fichiers, paquets, bloqueurs, et émet `planToken` |
| `create` | oui | Génère le projet (exige `confirm: true` + `planToken` ; rejette une cible non vide) |
| `plan_stack` | non | Prévisualise une stack `monorepo` ou `polyrepo` multi-applications et émet `planToken` |
| `create_stack` | oui | Génère la stack à l'intérieur de `--root` (exige `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | Prévisualise ou ajoute des recipes (`planToken` exigé à l'application ; conserve les fichiers modifiés) |
| `check` | `fix: true` | Audit de conformité hors ligne structure/manifest/skill (`schema/check.schema.json`) |
| `doctor` | non | Contrôle de santé du projet (le CLI `doctor` ajoute des sondes de chaîne d'outils) |
| `outdated` | non | Compare les plages de dépendances déclarées avec le kit actuel |
| `list_tools`, `tool_guide` | non | Outils externes Lighthouse en lecture seule (`tool_guide` exécute la porte de sécurité pré-installation hors ligne) |
| `upgrade_tools` | non | Vérifie les publications amont via un cache TTL (`3`/`7`/`30`d) ; hors ligne sauf `--allow-network` |
| `list_skills` | non | Liste les 8 skills progressifs et le statut d'installation |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Prévisualise ou installe/met à niveau les skills progressifs gérés par Zealakit (`planToken` exigé) |
| `audit_skills` | non | Audit de sécurité statique hors ligne des skills du workspace et des docs agent |

## Règles de sécurité

- Chaque chemin est résolu relativement à `--root` avec suivi des symlinks ; les échappements sont refusés.
- Tous les appels mutants (`create`, `create_stack`, `add`, `check` avec `fix: true`, `add_skill`, `upgrade_skills`) exigent un `planToken` émis par le serveur lors d'un dry run antérieur.
- Les réponses qui contiennent du contenu de workspace ou externe portent un encadrement `untrustedDataNotice` au niveau supérieur.
- `--allow-destructive` débloque `overwriteFiles` / `force` ; stdout ne porte que des messages de protocole.
