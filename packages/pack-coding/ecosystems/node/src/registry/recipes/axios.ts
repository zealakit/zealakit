import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "axios",
  capability: {
    schemaVersion: 1,
    provides: ["fetch-client"],
    mode: "declarative",
    verification: ["manifest-dependency"],
  },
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
