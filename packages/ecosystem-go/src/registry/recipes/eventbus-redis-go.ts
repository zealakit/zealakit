import { defineGoRecipe } from "./define.js";
import { appendEnvSection } from "./shared.js";

export default defineGoRecipe({
  id: "eventbus-redis-go",
  name: "EventBus (Redis Streams)",
  hint: "Redis Streams adapter implementing the domain EventBus port (reuses go-redis)",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
  dependsOn: ["eventbus-go", "redis"],
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "EVENT_BUS_GROUP",
      `# EventBus (Redis Streams)
EVENT_BUS_GROUP=app-consumers`,
    );
  },
});
