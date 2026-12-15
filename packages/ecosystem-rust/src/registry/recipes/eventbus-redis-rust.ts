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
  id: "eventbus-redis-rust",
  name: "EventBus (Redis Streams)",
  hint: "Redis Streams adapter implementing the domain EventBus port (redis + tokio)",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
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
    appendEnvLine(path.join(targetDir, ".env"), "REDIS_URL", "redis://localhost:6379/0");
    appendEnvLine(path.join(targetDir, ".env.example"), "REDIS_URL", "");
    appendEnvLine(path.join(targetDir, ".env"), "EVENT_BUS_GROUP", "app-consumers");
    appendEnvLine(path.join(targetDir, ".env.example"), "EVENT_BUS_GROUP", "");
  },
});
