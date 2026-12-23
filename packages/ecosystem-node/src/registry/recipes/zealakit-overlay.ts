import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-overlay",
  name: "Zealakit Overlay",
  hint: "Optional headless Popover, Tooltip, Dialog, and ContextMenu primitives",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["overlay", "dialog", "modal", "sheet", "drawer", "popover", "tooltip", "context-menu"],
  packages: {
    "@zealakit/overlay": "^1.2.4",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/overlay-react": "^1.2.4" },
    next: { "@zealakit/overlay-react": "^1.2.4" },
    "astro-react-client": { "@zealakit/overlay-react": "^1.2.4" },
    "astro-react-hybrid": { "@zealakit/overlay-react": "^1.2.4" },
    "vite-vue": { "@zealakit/overlay-vue": "^1.2.4" },
    nuxt: { "@zealakit/overlay-vue": "^1.2.4" },
    "vite-svelte": { "@zealakit/overlay-svelte": "^1.2.4" },
  },
});
