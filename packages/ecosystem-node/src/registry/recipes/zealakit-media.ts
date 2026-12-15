import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-media",
  name: "Zealakit Media",
  hint: "Optional Rust/Wasm image, video, and audio processing SDKs with AI agent tools and workers",
  category: "zealakit",
  supportedScopes: ["client", "hybrid", "server", "infrastructure"],
  exclusive: false,
  default: false,
  packages: {
    "@zealakit/media-image": "^1.0.0-beta.5",
    "@zealakit/media-video": "^1.0.0-beta.5",
    "@zealakit/media-audio": "^1.0.0-beta.5",
  },
});
