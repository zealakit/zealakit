import { type FinalizeContext, writeStagedFile } from "@zealakit/core/ecosystem";
import { defineGoRecipe } from "./define.js";

type Database = {
  recipe: string;
  service: string;
  env: Record<string, string>;
};

const DATABASES: Database[] = [
  {
    recipe: "postgres",
    service: `    image: postgres:17-alpine
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app
    ports:
      - "5432:5432"
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app"]
      interval: 5s
      timeout: 3s
      retries: 10`,
    env: { DATABASE_URL: "postgres://postgres:postgres@db:5432/app?sslmode=disable" },
  },
  {
    recipe: "mysql",
    service: `    image: mysql:8.4
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: app
    ports:
      - "3306:3306"
    volumes:
      - db-data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-ppassword"]
      interval: 5s
      timeout: 3s
      retries: 10`,
    env: { DATABASE_URL: "root:password@tcp(db:3306)/app?parseTime=true&charset=utf8mb4&loc=UTC" },
  },
  {
    recipe: "mongodb",
    service: `    image: mongo:8
    ports:
      - "27017:27017"
    volumes:
      - db-data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping')"]
      interval: 5s
      timeout: 3s
      retries: 10`,
    env: { MONGODB_URI: "mongodb://db:27017", MONGODB_DATABASE: "app" },
  },
];

const REDIS_SERVICE = `    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10`;

const TEMPLATE_PORTS: Record<string, { env: string; port: number } | undefined> = {
  "stdlib-api": { env: "HTTP_PORT", port: 8080 },
  "gin-api": { env: "APP_PORT", port: 8080 },
  "stdlib-worker": undefined,
};

/** compose.yaml for `templateId`, with `db` / `redis` services when selected. */
export function composeFor(templateId: string, recipeIds: readonly string[]): string {
  const http = TEMPLATE_PORTS[templateId];
  const database = DATABASES.find((candidate) => recipeIds.includes(candidate.recipe));
  const hasRedis = recipeIds.includes("redis");

  const app = ["  app:", "    build: ."];
  if (http) {
    app.push("    ports:", `      - "${http.port}:${http.port}"`);
  }
  const environment: string[] = [];
  if (http) environment.push(`      ${http.env}: "${http.port}"`);
  for (const [key, value] of Object.entries(database?.env ?? {})) {
    environment.push(`      ${key}: "${value}"`);
  }
  if (hasRedis) {
    environment.push('      REDIS_URL: "redis://redis:6379/0"');
  }
  if (environment.length > 0) app.push("    environment:", ...environment);
  if (database || hasRedis) {
    app.push("    depends_on:");
    if (database) app.push("      db:", "        condition: service_healthy");
    if (hasRedis) app.push("      redis:", "        condition: service_healthy");
  }

  const lines = ["services:", ...app];
  if (database) lines.push("", "  db:", database.service);
  if (hasRedis) lines.push("", "  redis:", REDIS_SERVICE);
  if (database) lines.push("", "volumes:", "  db-data:");
  return `${lines.join("\n")}\n`;
}

export function hasGoBackingService(recipeIds: readonly string[]): boolean {
  return (
    DATABASES.some((candidate) => recipeIds.includes(candidate.recipe)) ||
    recipeIds.includes("redis")
  );
}

function finalizeCompose(targetDir: string, { config }: FinalizeContext): void {
  if (!hasGoBackingService(config.recipeIds)) return;
  writeStagedFile(targetDir, "compose.yaml", composeFor(config.templateId, config.recipeIds));
}

export default defineGoRecipe({
  id: "docker-go",
  name: "Docker",
  hint: "Multi-stage Dockerfile + compose (adds a db service with a database recipe)",
  category: "infrastructure",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  finalize: finalizeCompose,
});
