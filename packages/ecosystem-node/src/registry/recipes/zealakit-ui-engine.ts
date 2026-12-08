import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-ui-engine",
  name: "Zealakit UI Engine",
  hint: "Optional page-wide runtime (layers, focus, positioning, presence, drag) for @zealakit/* UI packages",
  category: "zealakit",
  supportedScopes: ["client", "hybrid"],
  exclusive: false,
  default: false,
  packages: {
    "@zealakit/ui-engine": "1.0.0-beta.2",
  },
});
