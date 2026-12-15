import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-datagrid",
  name: "Zealakit DataGrid",
  hint: "Optional headless, spreadsheet-capable data grid with virtualization and undo/redo",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/datagrid": "^1.0.0-beta.5",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/datagrid-react": "^1.0.0-beta.5" },
    next: { "@zealakit/datagrid-react": "^1.0.0-beta.5" },
    "astro-react-client": { "@zealakit/datagrid-react": "^1.0.0-beta.5" },
    "astro-react-hybrid": { "@zealakit/datagrid-react": "^1.0.0-beta.5" },
    "vite-vue": { "@zealakit/datagrid-vue": "^1.0.0-beta.5" },
    nuxt: { "@zealakit/datagrid-vue": "^1.0.0-beta.5" },
    "vite-svelte": { "@zealakit/datagrid-svelte": "^1.0.0-beta.5" },
  },
});
