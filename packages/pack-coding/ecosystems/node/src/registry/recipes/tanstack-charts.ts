import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "tanstack-charts",
  name: "TanStack Charts",
  hint: "Opt-in lightweight, type-safe, design-system-friendly charts with opt-in Canvas 2D (React, Vue, Svelte)",
  category: "visualization",
  supportedScopes: ["client", "hybrid"],
  uiFrameworks: ["react", "vue", "svelte"],
  exclusive: false,
  default: false,
  packages: {
    "@tanstack/charts": "^1.5.1",
  },
});
