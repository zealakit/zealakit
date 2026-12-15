import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "eventbus-rust",
  name: "EventBus (In-Process)",
  hint: "Vendor-agnostic EventBus trait + zero-dep in-process default for Axum & CLI workers",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
  fileTransforms: {
    "rust-axum-api": [
      { file: "src/domain/mod.rs", append: "\npub mod events;\n" },
      { file: "src/infrastructure/mod.rs", append: "\npub mod messaging;\n" },
    ],
  },
});
