import assert from "node:assert/strict";

import { templateSuite } from "../helpers/cases.js";

type BiomeConfig = {
  root?: boolean;
  javascript?: { parser?: { unsafeParameterDecoratorsEnabled?: boolean } };
  linter?: { domains?: Record<string, string> };
};

templateSuite("hono", {
  pass: [
    {
      name: "biome",
      recipes: ["biome"],
      exists: [
        "biome.json",
        "src/bootstrap/main.ts",
        "src/bootstrap/create-app.ts",
        "src/presentation/http/errors/error-handler.ts",
        "src/presentation/http/middleware/auth.ts",
        "src/presentation/http/middleware/request-logging.ts",
        "src/presentation/http/middleware/validate.ts",
        "src/presentation/http/response/http-response.ts",
        "test/app.e2e-spec.ts",
        "test/http-lifecycle.spec.ts",
        "vitest.config.ts",
        ".agents/skills/structure-ddd/SKILL.md",
        ".agents/skills/hono/SKILL.md",
        "AGENTS.md",
      ],
      absent: [
        "src/presentation/http/middleware/.gitkeep",
        "src/application/.gitkeep",
        "src/bootstrap/modules/.gitkeep",
        "src/domain/.gitkeep",
        "src/infrastructure/persistence/.gitkeep",
        "src/infrastructure/security/crypto/.gitkeep",
        "src/presentation/http/api/v1/.gitkeep",
        "src/lib/apis/example.ts",
        "src/bootstrap/modules/feature-a.ts",
        "src/bootstrap/modules/feature-b.ts",
        "src/domain/feature-a",
        "src/domain/feature-b",
        "src/application/feature-a",
        "src/application/feature-b",
        "src/infrastructure/persistence/feature-a",
        "src/infrastructure/persistence/feature-b",
        "src/presentation/http/api/v1/feature-a",
        "src/presentation/http/api/v1/feature-b",
        ".agents/skills/structure-ddd/references/feature-a-walkthrough.md",
      ],
      deps: ["hono", "@hono/node-server"],
      noDeps: ["@nestjs/common"],
      scripts: { dev: "tsx watch src/bootstrap/main.ts" },
      contains: {
        "AGENTS.md": [".agents/skills/hono/SKILL.md"],
        "vitest.config.ts": ["**/*.e2e-spec.ts"],
      },
      check: (app) => {
        const biome = app.json<BiomeConfig>("biome.json");
        assert.equal(biome.root, undefined);
        assert.equal(biome.javascript?.parser?.unsafeParameterDecoratorsEnabled, undefined);
        assert.equal(biome.linter?.domains?.next, undefined);
      },
    },
    {
      name: "eslint",
      recipes: ["eslint"],
      exists: ["eslint.config.js"],
      absent: ["biome.json"],
      noDevDeps: ["eslint-plugin-react-hooks"],
      contains: { "eslint.config.js": ["globals.node"] },
      excludes: { "eslint.config.js": ["react-hooks"] },
    },
    {
      name: "drizzle-orm + biome",
      recipes: ["drizzle-orm", "biome"],
      exists: [
        "src/infrastructure/persistence/drizzle/drizzle.bootstrap.ts",
        "src/infrastructure/persistence/drizzle/drizzle.client.ts",
        "drizzle.config.ts",
      ],
      absent: ["src/infrastructure/persistence/drizzle/drizzle.module.ts"],
      deps: ["hono"],
      noDeps: ["better-sqlite3", "@nestjs/typeorm"],
      contains: {
        "src/bootstrap/container.ts": ["// import { createDrizzleClient }"],
        "drizzle.config.ts": [
          "DRIZZLE_DIALECTS",
          "resolveDrizzleDialect",
          "file:./data/app.db",
          "mkdirSync",
        ],
      },
    },
    {
      name: "type-orm enables decorators",
      recipes: ["type-orm"],
      contains: {
        "tsconfig.json": ['"experimentalDecorators": true'],
        "src/bootstrap/container.ts": ["// import { createTypeOrmDataSource }"],
      },
    },
    {
      name: "prisma",
      recipes: ["prisma"],
      exists: [
        "src/infrastructure/persistence/prisma/prisma.bootstrap.ts",
        "src/infrastructure/persistence/prisma/prisma.client.ts",
        "prisma/schema.prisma",
        "prisma.config.ts",
      ],
      absent: ["src/infrastructure/persistence/prisma/prisma.module.ts"],
      deps: ["@prisma/client"],
      devDeps: ["prisma"],
      contains: {
        "src/bootstrap/container.ts": ["// import { createPrismaClient }"],
        "AGENTS.md": [".agents/skills/prisma/SKILL.md"],
        "prisma.config.ts": ["DATABASE_URL", "file:./data/app.db", "mkdirSync"],
      },
      check(app) {
        assert.doesNotMatch(app.read("prisma/schema.prisma"), /^\s*url\s*=/m);
      },
    },
    {
      name: "hono-auth",
      recipes: ["hono-auth"],
      exists: [
        "src/domain/auth/auth.ports.ts",
        "src/application/auth/auth.service.ts",
        "src/infrastructure/security/jwt-token.service.ts",
        "src/infrastructure/security/scrypt-password-hasher.ts",
        "src/infrastructure/persistence/memory-user.repository.ts",
        "src/presentation/http/api/v1/auth/auth.routes.ts",
      ],
      contains: {
        "src/bootstrap/create-app.ts": ['app.route("/api/v1/auth", createAuthRoutes())'],
        ".env.example": ["JWT_SECRET="],
        "AGENTS.md": [".agents/skills/hono-auth/SKILL.md"],
      },
    },
  ],
  reject: [{ name: "kyjs (client)", recipes: ["kyjs"] }],
});
