import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "realtime-node",
  name: "Realtime (WebSocket + SSE)",
  hint: "WebSocket gateway + SSE stream with auth handshake hook & heartbeat",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  overlayPackages: {
    nest: {
      "@nestjs/websockets": "^11.1.0",
      "@nestjs/platform-ws": "^11.1.0",
      ws: "^8.18.0",
    },
    hono: {
      "@hono/node-ws": "^1.3.0",
    },
  },
  overlayDevPackages: {
    nest: {
      "@types/ws": "^8.5.14",
    },
  },
  fileTransforms: {
    nest: [
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { RealtimeModule } from "./modules/realtime.module.js";',
      },
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-modules",
        insert: "RealtimeModule,",
      },
      {
        file: "src/bootstrap/main.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { WsAdapter } from "@nestjs/platform-ws";',
      },
      {
        file: "src/bootstrap/main.ts",
        marker: "// zealakit-protocol-mounts",
        insert: "  app.useWebSocketAdapter(new WsAdapter(app));",
      },
    ],
    hono: [
      {
        file: "src/bootstrap/create-app.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { registerRealtimeRoutes } from "../presentation/realtime/realtime.routes.js";',
      },
      {
        file: "src/bootstrap/create-app.ts",
        marker: "// zealakit-protocol-mounts",
        insert: "  registerRealtimeRoutes(app);",
      },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "REALTIME_HEARTBEAT_MS",
      `# Realtime (WebSocket / SSE)
REALTIME_HEARTBEAT_MS=25000`,
    );
  },
});
