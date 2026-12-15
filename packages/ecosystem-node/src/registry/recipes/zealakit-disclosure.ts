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
    "@zealakit/disclosure": "^1.3.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/disclosure-react": "^1.3.3" },
    next: { "@zealakit/disclosure-react": "^1.3.3" },
    "astro-react-client": { "@zealakit/disclosure-react": "^1.3.3" },
    "astro-react-hybrid": { "@zealakit/disclosure-react": "^1.3.3" },
    "vite-vue": { "@zealakit/disclosure-vue": "^1.3.3" },
    nuxt: { "@zealakit/disclosure-vue": "^1.3.3" },
    "vite-svelte": { "@zealakit/disclosure-svelte": "^1.3.3" },
  },
});
