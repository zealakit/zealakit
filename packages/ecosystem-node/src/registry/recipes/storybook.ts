import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "storybook",
  name: "Storybook",
  hint: "Component docs and UI testing",
  category: ["ui", "testing", "documentation"],
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  promptGroup: "dev-tools",
  packages: {},
  overlayDevDependencies: {
    "vite-react": {
      storybook: "^11.0.7",
      "@storybook/react-vite": "^11.0.7",
    },
    "astro-react-client": {
      storybook: "^11.0.7",
      "@storybook/react-vite": "^11.0.7",
    },
    "astro-react-hybrid": {
      storybook: "^11.0.7",
      "@storybook/react-vite": "^11.0.7",
    },
    next: {
      storybook: "^11.0.7",
      "@storybook/nextjs": "^11.0.7",
    },
    "vite-vue": {
      storybook: "^11.0.7",
      "@storybook/vue3-vite": "^11.0.7",
    },
    "vite-svelte": {
      storybook: "^11.0.7",
      "@storybook/sveltekit": "^11.0.7",
    },
    nuxt: {
      storybook: "^11.0.7",
      "@storybook/vue3-vite": "^11.0.7",
    },
  },
  devDependencies: {},
  scripts: {
    storybook: "storybook dev -p 6006",
    "build-storybook": "storybook build",
  },
});
