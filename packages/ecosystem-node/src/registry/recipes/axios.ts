import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "axios",
  name: "Axios",
  category: "fetcher",
  supportedScopes: ["client", "hybrid", "mobile"],
  exclusive: true,
  packages: {
    axios: "^1.22.0",
  },
  devDependencies: {},
  scripts: {},
});
