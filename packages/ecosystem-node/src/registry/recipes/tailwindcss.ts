import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "tailwindcss",
  name: "Tailwind CSS",
  hint: "Utility-first CSS framework",
  category: "css",
  supportedScopes: ["client", "hybrid"],
  exclusive: true,
  packages: {
    tailwindcss: "^4.3.3",
    "tailwind-merge": "^3.7.0",
  },
  overlayPackages: {
    "vite-react": { "@tailwindcss/vite": "^4.3.3" },
    "vite-vue": { "@tailwindcss/vite": "^4.3.3" },
    "vite-svelte": { "@tailwindcss/vite": "^4.3.3" },
    nuxt: { "@tailwindcss/vite": "^4.3.3" },
    "astro-react-client": { "@tailwindcss/vite": "^4.3.3" },
    "astro-react-hybrid": { "@tailwindcss/vite": "^4.3.3" },
    next: { "@tailwindcss/postcss": "^4.3.3" },
  },
});
