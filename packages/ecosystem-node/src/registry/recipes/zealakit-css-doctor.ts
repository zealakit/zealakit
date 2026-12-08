import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-css-doctor",
  name: "Zealakit CSS Doctor",
  hint: "Optional Rust/LightningCSS diagnostics, health score, and build-time CSS splitting",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "dev-tools",
  devDependencies: {
    "@zealakit/css-doctor-cli": "^1.2.1",
  },
  overlayDevDependencies: {
    "vite-react": { "@zealakit/css-doctor-vite": "^1.2.1" },
    "vite-vue": { "@zealakit/css-doctor-vite": "^1.2.1" },
    "vite-svelte": { "@zealakit/css-doctor-vite": "^1.2.1" },
    "astro-react-client": { "@zealakit/css-doctor-vite": "^1.2.1" },
    "astro-react-hybrid": { "@zealakit/css-doctor-vite": "^1.2.1" },
    next: { "@zealakit/css-doctor-next": "^1.2.1" },
    nuxt: { "@zealakit/css-doctor-nuxt": "^1.2.1" },
  },
  scripts: {
    "css:check": "css-doctor check",
  },
});
