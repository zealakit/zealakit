import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-treeview",
  name: "Zealakit TreeView",
  hint: "Optional headless tree with selection, tri-state checkboxes, drag-and-drop, and virtualization",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["tree", "treeview", "hierarchy", "folder"],
  packages: {
    "@zealakit/treeview": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/treeview-react": "^1.0.0" },
    next: { "@zealakit/treeview-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/treeview-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/treeview-react": "^1.0.0" },
    "vite-vue": { "@zealakit/treeview-vue": "^1.0.0" },
    nuxt: { "@zealakit/treeview-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/treeview-svelte": "^1.0.0" },
  },
});
