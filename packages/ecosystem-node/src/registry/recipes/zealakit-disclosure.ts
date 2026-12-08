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
    "@zealakit/disclosure": "^1.3.1",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/disclosure-react": "^1.3.1" },
    next: { "@zealakit/disclosure-react": "^1.3.1" },
    "astro-react-client": { "@zealakit/disclosure-react": "^1.3.1" },
    "astro-react-hybrid": { "@zealakit/disclosure-react": "^1.3.1" },
    "vite-vue": { "@zealakit/disclosure-vue": "^1.3.1" },
    nuxt: { "@zealakit/disclosure-vue": "^1.3.1" },
    "vite-svelte": { "@zealakit/disclosure-svelte": "^1.3.1" },
  },
});
