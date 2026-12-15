import { appendEnvSection } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "realtime-python",
  name: "Realtime (WebSocket + SSE)",
  hint: "FastAPI WebSocket + StreamingResponse SSE endpoints with lifespan cleanup",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  fileTransforms: {
    "fastapi-api": [
      {
        file: "src/app/main.py",
        marker: "# zealakit-protocol-imports",
        insert: "from app.presentation.realtime.router import router as realtime_router",
      },
      {
        file: "src/app/main.py",
        marker: "# zealakit-protocol-mounts",
        insert: "    app.include_router(realtime_router)",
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
