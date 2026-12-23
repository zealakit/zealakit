import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-progress",
  name: "Zealakit Progress",
  hint: "Optional headless ProgressBar, ProgressCircle, and Stepper primitives",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["progress", "progress-bar", "progress-circle", "spinner", "stepper"],
  packages: {
    "@zealakit/progress": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/progress-react": "^1.0.0" },
    next: { "@zealakit/progress-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/progress-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/progress-react": "^1.0.0" },
    "vite-vue": { "@zealakit/progress-vue": "^1.0.0" },
    nuxt: { "@zealakit/progress-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/progress-svelte": "^1.0.0" },
  },
});
