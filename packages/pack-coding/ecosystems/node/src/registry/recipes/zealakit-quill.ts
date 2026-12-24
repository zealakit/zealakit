import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-quill",
  name: "Zealakit Quill",
  hint: "Optional headless rich-text editor with core-connected opt-in plugins",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: ["zealakit-ui-engine", "dompurify"],
  keywords: ["editor", "rich-text", "mdx", "composer", "markdown", "quill"],
  packages: {
    "@zealakit/quill": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-paragraph": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-basic-styles": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-heading": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-list": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-link": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-history": "^1.0.0-beta.3",
    "@zealakit/quill-plugin-clipboard": "^1.0.0-beta.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/quill-react": "^1.0.0-beta.3" },
    next: { "@zealakit/quill-react": "^1.0.0-beta.3" },
    "astro-react-client": { "@zealakit/quill-react": "^1.0.0-beta.3" },
    "astro-react-hybrid": { "@zealakit/quill-react": "^1.0.0-beta.3" },
    "vite-vue": { "@zealakit/quill-vue": "^1.0.0-beta.3" },
    nuxt: { "@zealakit/quill-vue": "^1.0.0-beta.3" },
    "vite-svelte": { "@zealakit/quill-svelte": "^1.0.0-beta.3" },
  },
});
