import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-datagrid",
  name: "Zealakit DataGrid",
  hint: "Optional headless, spreadsheet-capable data grid with virtualization and undo/redo",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["datagrid", "table", "grid", "spreadsheet", "virtualized"],
  packages: {
    "@zealakit/datagrid": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/datagrid-react": "^1.0.0" },
    next: { "@zealakit/datagrid-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/datagrid-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/datagrid-react": "^1.0.0" },
    "vite-vue": { "@zealakit/datagrid-vue": "^1.0.0" },
    nuxt: { "@zealakit/datagrid-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/datagrid-svelte": "^1.0.0" },
  },
});
