import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "realtime-rust",
  name: "WebSocket & SSE (Axum)",
  hint: "Axum WebSocket upgrade & SSE stream handlers with heartbeat & clean disconnect",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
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
    appendEnvSection(targetDir, "REALTIME_HEARTBEAT_MS", "REALTIME_HEARTBEAT_MS=25000");
  },
});
