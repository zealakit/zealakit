# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Andamiaje ligero de proyectos multilenguaje y reglas de arquitectura para agentes de IA y desarrolladores.**

Elige una plantilla, añade solo lo que necesitas y obtén un repositorio independiente con dependencias, scripts y reglas claras para agentes — sin demonios en segundo plano, sin manifiestos de workspace adicionales y sin conflictos con tus herramientas de IA existentes.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Importante** Zealakit es una herramienta de apoyo para andamiaje y reglas de arquitectura; los resultados generados por IA siguen dependiendo en gran medida del modelo subyacente y del esfuerzo de razonamiento. La revisión y verificación humana siguen siendo esenciales antes de confiar o publicar código generado, decisiones de arquitectura o dependencias, y los equipos deben evaluar si la estructura de carpetas y convenciones de Zealakit encajan con su código base y estándares de ingeniería antes de adoptarlo.

---

## Install

```bash
npm install --global zealakit@beta
```

O ejecútalo bajo demanda sin instalación global:

```bash
npx zealakit@beta create
```

Requiere **Node.js 22.12+** (consulta [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) para las herramientas de Go, Python y Rust).

---

## Quick start

### With your AI coding assistant

1. Instala globalmente (`npm install --global zealakit@beta`) o conecta MCP (`zealakit mcp --root .`).
2. Describe lo que deseas en lenguaje natural:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

Consulta [Plantillas de Prompts](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.es-ES.md) para plantillas listas para copiar en SPA, aplicaciones full-stack, monorepos, escritorio (Tauri v2), APIs backend, Python IA/datos y CLIs en Rust.

### With the CLI

```bash
zealakit create                              # configuración interactiva
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # previsualiza recetas antes de aplicar
zealakit check                               # verifica estructura, skills, i18n y reglas .env
```

Tras generar el proyecto, inicia tu aplicación dentro de `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Aclarar (`grill-me`):** Cuando un prompt es ambiguo, el agente hace 3–4 preguntas cortas de opción múltiple (incluida la elección del kit UI, por defecto **Zealakit Headless `@zealakit/*`**) en lugar de suponer en silencio.
2. **Aprobación del diseño (`system-design`):** Antes de crear archivos, el agente presenta una tabla compacta de **System Design & Tech Stack** y espera tu aprobación en un paso.
3. **Generación limpia:** Los proyectos se crean en su propio directorio `<project-name>/` (con `pnpm`, valores `.env` activos, `.env.example` solo con claves, i18n/layouts configurados y `.agents/skills/*` por workspace). Los proyectos no relacionados en el mismo chat permanecen aislados.
4. **Verificación estática:** Antes de terminar, el agente ejecuta `zealakit check`, audita `.agents/skills/*` y ejecuta `oxlint --deny-warnings`, `oxfmt --check`, `typecheck` y `build` — dejando el arranque y pruebas en vivo bajo tu control.

---

## Commands

Puntos de entrada principales de la CLI (flags completos, stacks, comandos `skill`/`tools` de Lighthouse y ejemplos en [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) y [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md)):

- `zealakit create [name]` — crea repositorios simples o `--stack` (`monorepo` / `polyrepo`), con `--dry-run` y `--json`
- `zealakit add <recipes...>` — fusiona nuevas recetas de forma segura en un proyecto existente
- `zealakit check` / `doctor` / `outdated` — audita estructura, skills, `.env`, dependencias y toolchains
- `zealakit skill` / `tools` / `info` — gestiona skills incluidos/progresivos, herramientas externas de Lighthouse y metadatos del registro

---

## Configuration

Cada proyecto generado registra `kitVersion`, `template`, `recipes` y `createdAt` en `zealakit.json` (con `$schema` apuntando a `./node_modules/zealakit/schema/zealakit.schema.json` en instalaciones locales, o a la URL fijada por `kitVersion`). Los valores globales/locales de la CLI (`pm`, `git`, `install`) se cargan desde `~/.config/zealakit/config.json`, `./zealakit.config.json` o `--config <file>` — consulta [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) y [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) / [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md).

---

## Exit codes

`0` = éxito / prompt cancelado · `1` = error interno · `2` = uso inválido · `3` = fallo de validación o `zealakit check`. Consulta [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) y [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md).

---

## Limitations & sizing guidance

- **No es un constructor autónomo en un solo clic:** Zealakit aporta estructura limpia, integración inicial y reglas de control, pero la calidad del resultado depende en gran medida del contexto de negocio que proporciones, y las respuestas de la IA pueden variar según el modelo y el esfuerzo de razonamiento.
- **Describe tu dominio real y escala:** Comparte tus flujos de negocio reales junto con la escala actual y futura prevista (prototipo/herramienta interna frente a sistema multiusuario de alta concurrencia). Un contexto claro evita tanto el **over-engineering** (complejidad y coste innecesarios) como el **under-sizing** (atajos difíciles de escalar después).

---

## FAQs

**¿Zealakit instala dependencias o inicia la app automáticamente?** En modo interactivo pregunta antes de instalar; con `-y` o `--json` omite la instalación salvo que se pase `--install`. Los agentes ejecutan verificaciones estáticas y de compilación y te entregan el comando exacto (`pnpm dev`, etc.) para que inicies la app tú mismo.

**¿Zealakit me ata a su runtime o sobrescribe mis reglas del editor?** No. Los proyectos generados tienen cero dependencias en tiempo de ejecución de Zealakit, y Zealakit nunca modifica `.claude/`, `.cursor/rules/` ni otras configuraciones de herramientas.

**¿Puedo elegir múltiples linters, librerías de estado o kits UI?** Las categorías exclusivas permiten una sola opción (`oxc`, `biome`, `eslint`; kits UI; librerías de estado). Las recetas no exclusivas (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) se combinan libremente.

**¿Zealakit soporta monorepos y stacks multilenguaje?** Sí — usa `--stack web=next,api=hono` (`monorepo` por defecto con `pnpm` workspaces y opción `--turbo`, o `--mode polyrepo` para repositorios hermanos Node/Go/Python/Rust).

---

## License

- **Core CLI, scaffolder, esquemas y `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (ver [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — uso comercial y comunitario libre con contribuciones bajo la Sección 5, concesión explícita de patentes con terminación por litigio, atribución/aviso de modificaciones y sin cesión de marcas (`zealakit skill install` / `add` copia guías markdown Apache-2.0 en `.agents/skills/`). Las contribuciones requieren firma [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Plantillas (`templates/`) y recetas (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)), para que los proyectos generados no hereden obligaciones `NOTICE` de Apache-2.0.

Código fuente: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
