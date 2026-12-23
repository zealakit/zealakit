import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-quill-viewer",
  name: "Zealakit Quill Viewer",
  hint: "SSR-safe read-only viewer for Quill documents, Markdown & safe MDX (no ui-engine)",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  dependsOn: [],
  keywords: ["viewer", "markdown", "mdx", "read-only", "ssr", "shiki", "quill"],
  packages: {
    "@zealakit/quill-viewer": "^1.0.0-beta.3",
  },
  overlayPackages: {
    "vite-react": { "@zealakit/quill-viewer-react": "^1.0.0-beta.3" },
    next: { "@zealakit/quill-viewer-react": "^1.0.0-beta.3" },
    "astro-react-client": { "@zealakit/quill-viewer-react": "^1.0.0-beta.3" },
    "astro-react-hybrid": { "@zealakit/quill-viewer-react": "^1.0.0-beta.3" },
    "vite-vue": { "@zealakit/quill-viewer-vue": "^1.0.0-beta.3" },
    nuxt: { "@zealakit/quill-viewer-vue": "^1.0.0-beta.3" },
    "vite-svelte": { "@zealakit/quill-viewer-svelte": "^1.0.0-beta.3" },
  },
});
