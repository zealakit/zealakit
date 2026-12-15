import fs from "node:fs";
import path from "node:path";

import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRecipe } from "./define.js";

function appendEnvExampleKey(targetDir: string, key: string): void {
  const filePath = path.join(targetDir, ".env.example");
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  const keyRe = new RegExp(`^\\s*${key}\\s*=`, "m");
  if (keyRe.test(content)) return;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const suffix = content.endsWith("\n") ? "" : eol;
  fs.writeFileSync(filePath, `${content}${suffix}${key}=${eol}`, "utf-8");
}

export default defineRecipe({
  id: "hono-auth",
  name: "Hono JWT auth",
  hint: "Stateless HS256 JWT + node:crypto scrypt password hashing with DDD layers",
  category: "auth",
  supportedScopes: ["server"],
  exclusive: true,
  structure: {
    requiredFiles: [
      "src/domain/auth/auth.ports.ts",
      "src/application/auth/auth.service.ts",
      "src/infrastructure/security/jwt-token.service.ts",
      "src/presentation/http/api/v1/auth/auth.routes.ts",
    ],
    requiredEnvKeys: ["JWT_SECRET"],
  },
  fileTransforms: {
    hono: [
      {
        file: "src/bootstrap/create-app.ts",
        pattern: /import \{ Hono \} from "hono";/,
        replacement:
          'import { Hono } from "hono";\nimport { createAuthRoutes } from "../presentation/http/api/v1/auth/auth.routes.js";',
      },
      {
        file: "src/bootstrap/create-app.ts",
        pattern: /app\.get\("\/health", \(c\) => c\.json\(\{ status: "ok" \}\)\);/,
        replacement:
          'app.get("/health", (c) => c.json({ status: "ok" }));\n  app.route("/api/v1/auth", createAuthRoutes());',
      },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "JWT_SECRET",
      `# Hono Auth (JWT)
JWT_SECRET=dev-local-jwt-secret-change-me`,
    );
    appendEnvExampleKey(targetDir, "JWT_SECRET");
  },
});
