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
  id: "realtime-rust",
  name: "WebSocket & SSE (Axum)",
  hint: "Axum WebSocket upgrade & SSE stream handlers with heartbeat & clean disconnect",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  crates: {
    axum: '{ version = "0.8", features = ["ws"] }',
    tokio: '{ version = "1", features = ["macros", "rt-multi-thread", "sync", "time"] }',
    "tokio-stream": "0.1",
  },
  fileTransforms: {
    "rust-axum-api": [
      {
        file: "src/presentation/mod.rs",
        append: "\npub mod realtime;\n",
      },
      {
        file: "src/presentation/http/mod.rs",
        marker: "// zealakit-protocol-routes",
        position: "before",
        insert:
          '.route("/ws", get(crate::presentation::realtime::ws_handler))\n.route("/events", get(crate::presentation::realtime::sse_handler))',
      },
    ],
  },
  finalize(targetDir) {
    appendEnvLine(path.join(targetDir, ".env"), "REALTIME_HEARTBEAT_MS", "25000");
    appendEnvLine(path.join(targetDir, ".env.example"), "REALTIME_HEARTBEAT_MS", "");
  },
});
