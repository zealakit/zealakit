import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-notice",
  name: "Zealakit Notice",
  hint: "Optional headless Toast, Alert, and Banner primitives (decoupled from @zealakit/overlay)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/notice": "^1.0.0-beta.5",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/notice-react": "^1.0.0-beta.5" },
    next: { "@zealakit/notice-react": "^1.0.0-beta.5" },
    "astro-react-client": { "@zealakit/notice-react": "^1.0.0-beta.5" },
    "astro-react-hybrid": { "@zealakit/notice-react": "^1.0.0-beta.5" },
    "vite-vue": { "@zealakit/notice-vue": "^1.0.0-beta.5" },
    nuxt: { "@zealakit/notice-vue": "^1.0.0-beta.5" },
    "vite-svelte": { "@zealakit/notice-svelte": "^1.0.0-beta.5" },
  },
});
