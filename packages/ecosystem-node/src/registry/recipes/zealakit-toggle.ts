import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-toggle",
  name: "Zealakit Toggle",
  hint: "Optional headless Switch, ToggleButton, and ToggleGroup primitives (beta.1)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/toggle": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/toggle-react": "^1.0.0" },
    next: { "@zealakit/toggle-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/toggle-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/toggle-react": "^1.0.0" },
    "vite-vue": { "@zealakit/toggle-vue": "^1.0.0" },
    nuxt: { "@zealakit/toggle-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/toggle-svelte": "^1.0.0" },
  },
});
