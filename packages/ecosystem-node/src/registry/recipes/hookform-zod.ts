import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "hookform-zod",
  name: "React Hook Form + Zod",
  hint: "Recommended",
  category: "form",
  supportedScopes: ["client", "hybrid", "mobile"],
  uiFrameworks: ["react", "react-native", "lynx"],
  exclusive: true,
  packages: {
    "react-hook-form": "^7.93.0",
    "@hookform/resolvers": "^7.0.20",
    zod: "^4.6.7",
  },
  devDependencies: {},
  scripts: {},
});
