import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "xyflow",
  name: "xyflow (Node Graph & Workflow Canvas)",
  hint: "Opt-in interactive node graphs, workflows, ERDs, and state machines (React, Vue, Svelte)",
  category: "visualization",
  supportedScopes: ["client", "hybrid"],
  uiFrameworks: ["react", "vue", "svelte"],
  exclusive: false,
  default: false,
  overlayPackages: {
    "vite-react": { "@xyflow/react": "^13.1.0" },
    next: { "@xyflow/react": "^13.1.0" },
    "astro-react-client": { "@xyflow/react": "^13.1.0" },
    "astro-react-hybrid": { "@xyflow/react": "^13.1.0" },
    "vite-vue": { "@xyflow/vue": "^2.0.3" },
    nuxt: { "@xyflow/vue": "^2.0.3" },
    "vite-svelte": { "@xyflow/svelte": "^2.1.0" },
  },
});
