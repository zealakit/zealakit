import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-notice",
  name: "Zealakit Notice",
  hint: "Optional headless Toast, Alert, and Banner primitives (decoupled from @zealakit/overlay)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["notice", "toast", "alert", "banner", "notification", "snackbar"],
  packages: {
    "@zealakit/notice": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/notice-react": "^1.0.0" },
    next: { "@zealakit/notice-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/notice-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/notice-react": "^1.0.0" },
    "vite-vue": { "@zealakit/notice-vue": "^1.0.0" },
    nuxt: { "@zealakit/notice-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/notice-svelte": "^1.0.0" },
  },
});
