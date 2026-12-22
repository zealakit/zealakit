import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-chrono",
  name: "Zealakit Chrono",
  hint: "Optional headless calendar, date, time, and datetime primitives",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/chrono": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": {
      "@zealakit/chrono-react": "^1.0.0",
      "@zealakit/chrono-picker-react": "^1.0.0",
    },
    next: {
      "@zealakit/chrono-react": "^1.0.0",
      "@zealakit/chrono-picker-react": "^1.0.0",
    },
    "astro-react-client": {
      "@zealakit/chrono-react": "^1.0.0",
      "@zealakit/chrono-picker-react": "^1.0.0",
    },
    "astro-react-hybrid": {
      "@zealakit/chrono-react": "^1.0.0",
      "@zealakit/chrono-picker-react": "^1.0.0",
    },
    "vite-vue": {
      "@zealakit/chrono-vue": "^1.0.0",
      "@zealakit/chrono-picker-vue": "^1.0.0",
    },
    nuxt: {
      "@zealakit/chrono-vue": "^1.0.0",
      "@zealakit/chrono-picker-vue": "^1.0.0",
    },
    "vite-svelte": {
      "@zealakit/chrono-svelte": "^1.0.0",
      "@zealakit/chrono-picker-svelte": "^1.0.0",
    },
  },
});
