import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "kyjs",
  name: "Ky",
  hint: "Lightweight Fetch-based HTTP client",
  category: "fetcher",
  supportedScopes: ["client", "hybrid", "mobile"],
  exclusive: true,
  packages: {
    ky: "^2.3.0",
  },
  devDependencies: {},
  scripts: {},
});
