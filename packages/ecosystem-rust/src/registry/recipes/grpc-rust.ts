import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "grpc-rust",
  name: "gRPC (Axum + Tonic)",
  hint: "Offline-safe Tonic gRPC server & stub layout (no unconditional protoc build.rs)",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  crates: {
    tonic: "0.12",
    prost: "0.13",
  },
  fileTransforms: {
    "rust-axum-api": [
      { file: "src/presentation/mod.rs", append: "\npub mod grpc;\n" },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(targetDir, "GRPC_PORT", "GRPC_PORT=50051");
  },
});
