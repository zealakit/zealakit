import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-omniselect",
  name: "Zealakit Omniselect",
  hint: "Optional headless NativeSelect (./native) and Select combobox/multi-select (./select)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/omniselect": "^1.0.0-beta.4",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/omniselect-react": "^1.0.0-beta.4" },
    next: { "@zealakit/omniselect-react": "^1.0.0-beta.4" },
    "astro-react-client": { "@zealakit/omniselect-react": "^1.0.0-beta.4" },
    "astro-react-hybrid": { "@zealakit/omniselect-react": "^1.0.0-beta.4" },
    "vite-vue": { "@zealakit/omniselect-vue": "^1.0.0-beta.4" },
    nuxt: { "@zealakit/omniselect-vue": "^1.0.0-beta.4" },
    "vite-svelte": { "@zealakit/omniselect-svelte": "^1.0.0-beta.4" },
  },
});
