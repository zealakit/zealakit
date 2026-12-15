import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-pdf",
  name: "Zealakit PDF",
  hint: "Optional Rust/Wasm PDF toolkit (core processing + strictly view-only UI adapters)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid", "server", "infrastructure"],
  exclusive: false,
  default: false,
  packages: {
    "@zealakit/pdf": "^1.0.0-beta.4",
  },
  overlayPackages: {
    "vite-react": {
      "@zealakit/pdf-react": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    next: {
      "@zealakit/pdf-react": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    "astro-react-client": {
      "@zealakit/pdf-react": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    "astro-react-hybrid": {
      "@zealakit/pdf-react": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    "vite-vue": {
      "@zealakit/pdf-vue": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    nuxt: {
      "@zealakit/pdf-vue": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
    "vite-svelte": {
      "@zealakit/pdf-svelte": "^1.0.0-beta.4",
      "@zealakit/ui-engine": "1.0.0-beta.4",
    },
  },
});
