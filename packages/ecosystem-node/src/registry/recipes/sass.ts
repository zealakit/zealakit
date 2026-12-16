import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "sass",
  name: "Sass",
  hint: "SCSS/Sass preprocessor for modular stylesheets",
  category: "css",
  supportedScopes: ["client", "hybrid"],
  exclusive: true,
  packages: {},
  devDependencies: {
    sass: "^1.109.0",
  },
});
