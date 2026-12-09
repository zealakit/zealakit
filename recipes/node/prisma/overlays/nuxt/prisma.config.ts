import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL?.trim() || "file:./data/app.db";

if (databaseUrl.startsWith("file:")) {
  const filePath = databaseUrl.slice("file:".length).split("?", 1)[0];
  if (filePath && filePath !== ":memory:") {
    mkdirSync(dirname(resolve(filePath)), { recursive: true });
  }
}

/**
 * Prisma CLI config (migrate / studio / generate datasource).
 * Defaults to local SQLite (`file:./data/app.db`) when DATABASE_URL is unset.
 * Runtime PrismaClient still needs a driver adapter — see prisma.client.ts.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
