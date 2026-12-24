import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "eventbus-redis-rust",
  name: "EventBus (Redis Streams)",
  hint: "Redis Streams adapter implementing the domain EventBus port (redis + tokio)",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  dependsOn: ["eventbus-rust"],
  crates: {
    redis: '{ version = "0.29", features = ["tokio-comp"] }',
    tokio: '{ version = "1", features = ["macros", "rt-multi-thread", "sync", "time"] }',
  },
  fileTransforms: {
    "rust-axum-api": [
      {
        file: "src/infrastructure/messaging.rs",
        append: "\npub mod redis_streams;\npub use redis_streams::RedisStreamsEventBus;\n",
      },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "REDIS_URL",
      "REDIS_URL=redis://localhost:6379/0\nEVENT_BUS_GROUP=app-consumers",
    );
  },
});
