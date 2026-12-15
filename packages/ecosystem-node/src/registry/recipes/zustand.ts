import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zustand",
  name: "Zustand",
  category: "state",
  supportedScopes: ["client", "hybrid", "mobile"],
  uiFrameworks: ["react", "react-native", "lynx"],
  exclusive: true,
  packages: {
    zustand: "^5.0.16",
  },
  devDependencies: {},
  scripts: {},
});
