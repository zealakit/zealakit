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
    "@zealakit/overlay": "^1.2.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/overlay-react": "^1.2.3" },
    next: { "@zealakit/overlay-react": "^1.2.3" },
    "astro-react-client": { "@zealakit/overlay-react": "^1.2.3" },
    "astro-react-hybrid": { "@zealakit/overlay-react": "^1.2.3" },
    "vite-vue": { "@zealakit/overlay-vue": "^1.2.3" },
    nuxt: { "@zealakit/overlay-vue": "^1.2.3" },
    "vite-svelte": { "@zealakit/overlay-svelte": "^1.2.3" },
  },
});
