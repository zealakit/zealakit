import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zustand",
  name: "Zustand",
  category: "state",
  supportedScopes: ["client", "hybrid", "mobile"],
  uiFrameworks: ["react", "react-native"],
  exclusive: true,
  packages: {
    zustand: "^5.1.0",
  },
  devDependencies: {},
  scripts: {},
});
