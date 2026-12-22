import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-disclosure",
  name: "Zealakit Disclosure",
  hint: "Optional headless Collapsible and Accordion primitives with accessible keyboard navigation",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/disclosure": "^1.3.4",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/disclosure-react": "^1.3.4" },
    next: { "@zealakit/disclosure-react": "^1.3.4" },
    "astro-react-client": { "@zealakit/disclosure-react": "^1.3.4" },
    "astro-react-hybrid": { "@zealakit/disclosure-react": "^1.3.4" },
    "vite-vue": { "@zealakit/disclosure-vue": "^1.3.4" },
    nuxt: { "@zealakit/disclosure-vue": "^1.3.4" },
    "vite-svelte": { "@zealakit/disclosure-svelte": "^1.3.4" },
  },
});
