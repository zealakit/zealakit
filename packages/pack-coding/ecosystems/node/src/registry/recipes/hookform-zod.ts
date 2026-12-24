import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "hookform-zod",
  name: "React Hook Form + Zod",
  hint: "Recommended",
  category: "form",
  supportedScopes: ["client", "hybrid", "mobile"],
  uiFrameworks: ["react", "react-native"],
  exclusive: true,
  packages: {
    "react-hook-form": "^7.94.0",
    "@hookform/resolvers": "^7.0.24",
    zod: "^4.6.7",
  },
  devDependencies: {},
  scripts: {},
});
