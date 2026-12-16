import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "eslint",
  name: "ESLint",
  hint: "Flat Config",
  category: "linter",
  supportedScopes: ["client", "server", "hybrid", "mobile"],
  exclusive: true,
  packages: {},
  devDependencies: {
    eslint: "^10.17.0",
    "@eslint/js": "^10.0.1",
    "typescript-eslint": "^8.76.0",
    globals: "^17.15.0",
  },
  overlayDevDependencies: {
    "vite-react": {
      "eslint-plugin-react-hooks": "^7.1.1",
      "eslint-plugin-react-refresh": "^0.5.8",
    },
    next: {
      "eslint-plugin-react-hooks": "^7.1.1",
      "eslint-plugin-react-refresh": "^0.5.8",
    },
    "astro-react-client": {
      "eslint-plugin-react-hooks": "^7.1.1",
      "eslint-plugin-astro": "^3.2.3",
    },
    "astro-react-hybrid": {
      "eslint-plugin-react-hooks": "^7.1.1",
      "eslint-plugin-astro": "^3.2.3",
    },
    "vite-vue": {
      "eslint-plugin-vue": "^10.13.0",
    },
    "vite-svelte": {
      "eslint-plugin-svelte": "^3.24.1",
      "svelte-eslint-parser": "^1.13.0",
    },
    nuxt: {
      "eslint-plugin-vue": "^10.13.0",
    },
    "react-native": {
      "eslint-plugin-react-hooks": "^7.1.1",
    },
    lynx: {
      "eslint-plugin-react-hooks": "^7.1.1",
    },
  },
  scripts: {
    lint: "eslint .",
    "lint:fix": "eslint . --fix",
  },
});
