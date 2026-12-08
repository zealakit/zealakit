import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-treeview",
  name: "Zealakit TreeView",
  hint: "Optional headless tree with selection, tri-state checkboxes, drag-and-drop, and virtualization",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/treeview": "^1.0.0-beta.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/treeview-react": "^1.0.0-beta.3" },
    next: { "@zealakit/treeview-react": "^1.0.0-beta.3" },
    "astro-react-client": { "@zealakit/treeview-react": "^1.0.0-beta.3" },
    "astro-react-hybrid": { "@zealakit/treeview-react": "^1.0.0-beta.3" },
    "vite-vue": { "@zealakit/treeview-vue": "^1.0.0-beta.3" },
    nuxt: { "@zealakit/treeview-vue": "^1.0.0-beta.3" },
    "vite-svelte": { "@zealakit/treeview-svelte": "^1.0.0-beta.3" },
  },
});
