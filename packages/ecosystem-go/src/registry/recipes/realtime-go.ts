import { defineGoRecipe } from "./define.js";
import { addGoRequires, appendEnvSection } from "./shared.js";

const GO_MODULES = {
  "github.com/coder/websocket": "v1.8.12",
} as const;

export default defineGoRecipe({
  id: "realtime-go",
  name: "WebSocket & SSE (Gin)",
  hint: "Gin WebSocket (coder/websocket) & SSE handlers with heartbeat & clean disconnect",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  goModules: { ...GO_MODULES },
  fileTransforms: {
    "gin-api": [
      {
        file: "internal/presentation/http/router/router.go",
        marker: "// zealakit-protocol-imports",
        position: "before",
        insert: '"example.com/zealakit/gin-api/internal/presentation/realtime"',
      },
      {
        file: "internal/presentation/http/router/router.go",
        marker: "// zealakit-protocol-mounts",
        position: "before",
        insert: 'engine.GET("/ws", realtime.WebSocket)\nengine.GET("/events", realtime.SSE)',
      },
    ],
  },
  finalize(targetDir) {
    addGoRequires(targetDir, GO_MODULES, "WebSocket & SSE");
    appendEnvSection(
      targetDir,
      "REALTIME_HEARTBEAT_MS",
      `# Realtime (WebSocket / SSE)
REALTIME_HEARTBEAT_MS=25000`,
    );
  },
});
