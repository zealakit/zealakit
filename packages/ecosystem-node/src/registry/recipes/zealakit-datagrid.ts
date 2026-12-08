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
    "@zealakit/datagrid": "^1.0.0-beta.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/datagrid-react": "^1.0.0-beta.3" },
    next: { "@zealakit/datagrid-react": "^1.0.0-beta.3" },
    "astro-react-client": { "@zealakit/datagrid-react": "^1.0.0-beta.3" },
    "astro-react-hybrid": { "@zealakit/datagrid-react": "^1.0.0-beta.3" },
    "vite-vue": { "@zealakit/datagrid-vue": "^1.0.0-beta.3" },
    nuxt: { "@zealakit/datagrid-vue": "^1.0.0-beta.3" },
    "vite-svelte": { "@zealakit/datagrid-svelte": "^1.0.0-beta.3" },
  },
});
