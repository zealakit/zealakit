import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-omniselect",
  name: "Zealakit Omniselect",
  hint: "Optional headless NativeSelect (./native) and Select combobox/multi-select (./select)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["select", "combobox", "autocomplete", "multiselect", "dropdown"],
  packages: {
    "@zealakit/omniselect": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/omniselect-react": "^1.0.0" },
    next: { "@zealakit/omniselect-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/omniselect-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/omniselect-react": "^1.0.0" },
    "vite-vue": { "@zealakit/omniselect-vue": "^1.0.0" },
    nuxt: { "@zealakit/omniselect-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/omniselect-svelte": "^1.0.0" },
  },
});
