import { finalizeHeadlessKit } from "../../headless-ui/index.js";
import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-headless-kit",
  name: "Zealakit Headless (beta)",
  hint: "unofficial beta · primitives · icons: lucide",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  headless: true,
  promptGroup: "zealakit-headless",
  dependsOn: [
    "zealakit-overlay",
    "zealakit-notice",
    "zealakit-omniselect",
    "zealakit-disclosure",
    "zealakit-toggle",
    "zealakit-progress",
    "zealakit-treeview",
    "zealakit-pattern-input",
    "zealakit-chrono",
    "zealakit-datagrid",
  ],
  packages: {
    "class-variance-authority": "^0.7.1",
    clsx: "^2.1.1",
  },
  overlayPackages: {
    "vite-react": { "lucide-react": "^1.66.0" },
    next: { "lucide-react": "^1.66.0" },
    "astro-react-client": { "lucide-react": "^1.66.0" },
    "astro-react-hybrid": { "lucide-react": "^1.66.0" },
    "vite-vue": { "lucide-vue-next": "^1.66.0" },
    nuxt: { "lucide-vue-next": "^1.66.0" },
    "vite-svelte": { "lucide-svelte": "^1.66.0" },
  },
  finalize: finalizeHeadlessKit,
});
