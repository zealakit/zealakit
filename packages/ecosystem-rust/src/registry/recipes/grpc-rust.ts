import fs from "node:fs";
import path from "node:path";

import { defineRustRecipe } from "./define.js";

function appendEnvLine(filePath: string, key: string, value: string): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  if (new RegExp(`^\\s*${key}\\s*=`, "m").test(content)) return;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const suffix = content.endsWith("\n") ? "" : eol;
  fs.writeFileSync(filePath, `${content}${suffix}${key}=${value}${eol}`, "utf-8");
}

export default defineRustRecipe({
  id: "grpc-rust",
  name: "gRPC (Axum + Tonic)",
  hint: "Offline-safe Tonic gRPC server & stub layout (no unconditional protoc build.rs)",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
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
    appendEnvLine(path.join(targetDir, ".env"), "GRPC_PORT", "50051");
    appendEnvLine(path.join(targetDir, ".env.example"), "GRPC_PORT", "");
  },
});
