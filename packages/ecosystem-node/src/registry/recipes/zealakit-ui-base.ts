import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-ui-base",
  name: "Zealakit UI Base",
  hint: "Styled base UI layer (zero @zealakit/* primitives; emits wrappers for installed primitives)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  headless: true,
  dependsOn: [],
  conflictsWith: ["shadcn-ui", "shadcn-vue", "nuxt-ui", "mui", "antd", "zealakit-headless-kit"],
  keywords: [
    "ui",
    "base-ui",
    "button",
    "input",
    "textarea",
    "checkbox",
    "radio",
    "badge",
    "card",
    "field-error",
  ],
  packages: {
    "class-variance-authority": "^0.7.1",
    clsx: "^2.1.1",
  },
  overlayPackages: {
    "vite-react": { "lucide-react": "^1.94.0" },
    next: { "lucide-react": "^1.94.0" },
    "astro-react-client": { "lucide-react": "^1.94.0" },
    "astro-react-hybrid": { "lucide-react": "^1.94.0" },
    "vite-vue": { "lucide-vue-next": "^1.0.0" },
    nuxt: { "lucide-vue-next": "^1.0.0" },
    "vite-svelte": { "lucide-svelte": "^1.0.1" },
  },
});
