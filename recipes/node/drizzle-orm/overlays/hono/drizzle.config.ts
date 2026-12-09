import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { defineConfig } from "drizzle-kit";

const DRIZZLE_DIALECTS = [
  "sqlite",
  "mysql",
  "postgresql",
  "turso",
  "singlestore",
  "gel",
] as const;

type DrizzleDialect = (typeof DRIZZLE_DIALECTS)[number];

function resolveDrizzleDialect(raw: string | undefined): DrizzleDialect {
  const value = raw?.trim() || "sqlite";
  if ((DRIZZLE_DIALECTS as readonly string[]).includes(value)) {
    return value as DrizzleDialect;
  }
  throw new Error(
    `Unsupported Drizzle dialect: "${value}". Expected one of: ${DRIZZLE_DIALECTS.join(", ")}`,
  );
}

const dialect = resolveDrizzleDialect(process.env.DB_DIALECT);
const url = process.env.DATABASE_URL?.trim() || "file:./data/app.db";

if (url.startsWith("file:")) {
  const filePath = url.slice("file:".length).split("?", 1)[0];
  if (filePath && filePath !== ":memory:") {
    mkdirSync(dirname(resolve(filePath)), { recursive: true });
  }
}

export default defineConfig({
  schema: "./src/infrastructure/persistence/drizzle/schema.ts",
  out: "./src/infrastructure/persistence/drizzle/migrations",
  dialect,
  dbCredentials: {
    url,
  },
});
