import { appendEnvSection } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "eventbus-redis-python",
  name: "EventBus (Redis Streams)",
  hint: "Async Redis Streams adapter implementing the domain EventBus port (redis.asyncio)",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
  dependsOn: ["eventbus-python"],
  dependencies: {
    redis: ">=5.2.0",
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "REDIS_URL",
      `# EventBus (Redis Streams)
REDIS_URL=redis://localhost:6379/0
EVENT_BUS_GROUP=app-consumers`,
    );
  },
});
