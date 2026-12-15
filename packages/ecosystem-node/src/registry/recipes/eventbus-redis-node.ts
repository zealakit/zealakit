import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "eventbus-redis-node",
  name: "EventBus (Redis Streams)",
  hint: "Redis Streams adapter implementing the domain EventBus port (ioredis)",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  dependsOn: ["eventbus-node"],
  packages: {
    ioredis: "^5.6.0",
  },
  fileTransforms: {
    nest: [
      {
        file: "src/bootstrap/modules/messaging.module.ts",
        pattern: /InProcessEventBus/g,
        replacement: "RedisStreamsEventBus",
      },
      {
        file: "src/bootstrap/modules/messaging.module.ts",
        pattern: /in-process-event-bus\.js/,
        replacement: "redis-streams-event-bus.js",
      },
    ],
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
