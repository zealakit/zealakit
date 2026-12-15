import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-pattern-input",
  name: "Zealakit Pattern Input",
  hint: "Optional headless NumberInput, MaskedInput, and InputOTP with IME and caret preservation",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine"],
  packages: {
    "@zealakit/pattern-input": "^1.0.0-beta.6",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/pattern-input-react": "^1.0.0-beta.6" },
    next: { "@zealakit/pattern-input-react": "^1.0.0-beta.6" },
    "astro-react-client": { "@zealakit/pattern-input-react": "^1.0.0-beta.6" },
    "astro-react-hybrid": { "@zealakit/pattern-input-react": "^1.0.0-beta.6" },
    "vite-vue": { "@zealakit/pattern-input-vue": "^1.0.0-beta.6" },
    nuxt: { "@zealakit/pattern-input-vue": "^1.0.0-beta.6" },
    "vite-svelte": { "@zealakit/pattern-input-svelte": "^1.0.0-beta.6" },
  },
});
