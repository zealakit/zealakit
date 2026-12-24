import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-pattern-input",
  name: "Zealakit Pattern Input",
  hint: "Optional headless NumberInput, MaskedInput, and InputOTP with IME and caret preservation",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  promptGroup: "zealakit-primitives",
  dependsOn: ["zealakit-ui-engine"],
  keywords: ["input", "otp", "pin", "mask", "number", "currency"],
  packages: {
    "@zealakit/pattern-input": "^1.0.0",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/pattern-input-react": "^1.0.0" },
    next: { "@zealakit/pattern-input-react": "^1.0.0" },
    "astro-react-client": { "@zealakit/pattern-input-react": "^1.0.0" },
    "astro-react-hybrid": { "@zealakit/pattern-input-react": "^1.0.0" },
    "vite-vue": { "@zealakit/pattern-input-vue": "^1.0.0" },
    nuxt: { "@zealakit/pattern-input-vue": "^1.0.0" },
    "vite-svelte": { "@zealakit/pattern-input-svelte": "^1.0.0" },
  },
});
