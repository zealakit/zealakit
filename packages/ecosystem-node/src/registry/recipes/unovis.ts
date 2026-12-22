import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "unovis",
  name: "Unovis",
  hint: "Opt-in specialized data visuals (XY, Donut, Sankey, Chord, TopoJSON Maps, Network; Apache-2.0)",
  category: "visualization",
  supportedScopes: ["client", "hybrid"],
  uiFrameworks: ["react", "vue", "svelte"],
  exclusive: false,
  default: false,
  packages: {
    "@unovis/ts": "^1.9.0",
  },
  overlayPackages: {
    "vite-react": { "@unovis/react": "^1.9.0" },
    next: { "@unovis/react": "^1.9.0" },
    "astro-react-client": { "@unovis/react": "^1.9.0" },
    "astro-react-hybrid": { "@unovis/react": "^1.9.0" },
    "vite-vue": { "@unovis/vue": "^1.9.0" },
    nuxt: { "@unovis/vue": "^1.9.0" },
    "vite-svelte": { "@unovis/svelte": "^1.9.0" },
  },
});
