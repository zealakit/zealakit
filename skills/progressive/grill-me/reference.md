# Grill-Me Reference

## Example: Underspecified Prompt (`"create a todo app v2"`)

1. **Platform:** Web SPA (Recommended) / Full-Stack Next.js / Desktop (Tauri)
2. **Core Flows:** Task list, create/edit/complete, filters & due dates (Recommended) / Add team auth & roles
3. **Storage:** Local browser storage (Recommended for demo) / Local SQLite (`data/app.db`) / PostgreSQL
4. **UI Kit:** Zealakit Headless `@zealakit/*` + Tailwind CSS (Recommended) / `shadcn-ui` / `mui` / `antd`

After the user replies, output the compact **System Design & Tech Stack** approval table (`Project & Folder`, `System Design / Topology`, `Frontend & UI Kit`, `Backend & Storage`, `Key Boundaries`) and wait for approval before scaffolding.

## Example: Dashboard & Workflow Request

- If the user picks **`shadcn-ui`**, **`shadcn-vue`**, **`antd`**, **`mui`**, or **`nuxt-ui`**: recommend their official chart stack for standard charts, and add `xyflow` (`-w xyflow`) for node-based workflow/graph editors (`@zealakit/datagrid` for data tables).
- If the user picks **Zealakit Headless (`zealakit-headless-kit`)** or a custom design system (`Zealestial UI` `--zl-*`): add `-w tanstack-charts` for lightweight/Canvas 2D charts or `-w unovis` for specialized visuals (Sankey, Chord, TopoJSON Maps, Network Graphs).
