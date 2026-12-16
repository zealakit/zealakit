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
    "@unovis/ts": "^1.8.1",
  },
  overlayPackages: {
    "vite-react": { "@unovis/react": "^1.8.1" },
    next: { "@unovis/react": "^1.8.1" },
    "astro-react-client": { "@unovis/react": "^1.8.1" },
    "astro-react-hybrid": { "@unovis/react": "^1.8.1" },
    "vite-vue": { "@unovis/vue": "^1.8.1" },
    nuxt: { "@unovis/vue": "^1.8.1" },
    "vite-svelte": { "@unovis/svelte": "^1.8.1" },
  },
});
