import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-overlay",
  name: "Zealakit Overlay",
  hint: "Optional headless Popover, Tooltip, Dialog, and ContextMenu primitives",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/overlay": "^1.2.1",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/overlay-react": "^1.2.1" },
    next: { "@zealakit/overlay-react": "^1.2.1" },
    "astro-react-client": { "@zealakit/overlay-react": "^1.2.1" },
    "astro-react-hybrid": { "@zealakit/overlay-react": "^1.2.1" },
    "vite-vue": { "@zealakit/overlay-vue": "^1.2.1" },
    nuxt: { "@zealakit/overlay-vue": "^1.2.1" },
    "vite-svelte": { "@zealakit/overlay-svelte": "^1.2.1" },
  },
});
