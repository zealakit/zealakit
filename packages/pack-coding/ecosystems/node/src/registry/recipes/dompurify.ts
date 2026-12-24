import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "dompurify",
  name: "DOMPurify",
  hint: "HTML sanitization helper for rich-text previews and untrusted markup",
  category: "utils",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  packages: {
    dompurify: "^3.5.2",
  },
  // dompurify 3.x ships bundled TypeScript types; @types/dompurify is a deprecated stub.
  devDependencies: {},
});
