import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "docker-rust",
  name: "Docker",
  hint: "Multi-stage Cargo release Dockerfile + .dockerignore (server, worker, and sidecar targets)",
  category: "infrastructure",
  supportedScopes: ["server", "infrastructure", "client"],
  exclusive: false,
});
