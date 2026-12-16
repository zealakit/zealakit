import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "unocss",
  name: "UnoCSS",
  hint: "Instant on-demand atomic CSS engine",
  category: "css",
  supportedScopes: ["client", "hybrid"],
  exclusive: true,
  packages: {},
  devDependencies: {
    unocss: "^66.14.0",
  },
  overlayDevDependencies: {
    nuxt: { "@unocss/nuxt": "^66.14.0" },
    "astro-react-client": { "@unocss/astro": "^66.14.0" },
    "astro-react-hybrid": { "@unocss/astro": "^66.14.0" },
    next: { "@unocss/postcss": "^66.14.0" },
  },
});
