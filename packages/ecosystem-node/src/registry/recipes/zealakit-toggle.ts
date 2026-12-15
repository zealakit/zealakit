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
    "@zealakit/toggle": "^1.0.0-beta.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/toggle-react": "^1.0.0-beta.3" },
    next: { "@zealakit/toggle-react": "^1.0.0-beta.3" },
    "astro-react-client": { "@zealakit/toggle-react": "^1.0.0-beta.3" },
    "astro-react-hybrid": { "@zealakit/toggle-react": "^1.0.0-beta.3" },
    "vite-vue": { "@zealakit/toggle-vue": "^1.0.0-beta.3" },
    nuxt: { "@zealakit/toggle-vue": "^1.0.0-beta.3" },
    "vite-svelte": { "@zealakit/toggle-svelte": "^1.0.0-beta.3" },
  },
});
