import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-progress",
  name: "Zealakit Progress",
  hint: "Optional headless ProgressBar, ProgressCircle, and Stepper primitives (beta.1)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/progress": "^1.0.0-beta.1",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/progress-react": "^1.0.0-beta.1" },
    next: { "@zealakit/progress-react": "^1.0.0-beta.1" },
    "astro-react-client": { "@zealakit/progress-react": "^1.0.0-beta.1" },
    "astro-react-hybrid": { "@zealakit/progress-react": "^1.0.0-beta.1" },
    "vite-vue": { "@zealakit/progress-vue": "^1.0.0-beta.1" },
    nuxt: { "@zealakit/progress-vue": "^1.0.0-beta.1" },
    "vite-svelte": { "@zealakit/progress-svelte": "^1.0.0-beta.1" },
  },
});
