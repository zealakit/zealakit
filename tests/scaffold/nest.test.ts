import assert from "node:assert/strict";

import { templateSuite } from "../helpers/cases.js";

type BiomeConfig = {
  root?: boolean;
  javascript?: { parser?: { unsafeParameterDecoratorsEnabled?: boolean } };
  linter?: { domains?: Record<string, string> };
};

templateSuite("nest", {
  pass: [
    {
      name: "biome",
      recipes: ["biome"],
      exists: [
        "biome.json",
        "src/bootstrap/main.ts",
        "src/presentation/http/health.controller.ts",
        "src/presentation/http/decorators/roles.decorator.ts",
        "src/presentation/http/decorators/skip-transform.decorator.ts",
        "src/presentation/http/filters/all-exceptions.filter.ts",
        "src/presentation/http/guards/roles.guard.ts",
        "src/presentation/http/interceptors/request-logging.interceptor.ts",
        "src/presentation/http/interceptors/transform-response.interceptor.ts",
        "src/presentation/http/pipes/app-validation.pipe.ts",
        "src/presentation/http/pipes/parse-id.pipe.ts",
        "src/presentation/http/pipes/trim-strings.pipe.ts",
        "test/app.e2e-spec.ts",
        "test/http-lifecycle.spec.ts",
        "vitest.config.ts",
        ".agents/skills/structure-ddd/SKILL.md",
        ".agents/skills/nestjs/SKILL.md",
        "AGENTS.md",
      ],
      absent: [
        "src/presentation/http/filters/.gitkeep",
        "src/presentation/http/guards/.gitkeep",
        "src/presentation/http/interceptors/.gitkeep",
        "src/presentation/http/pipes/.gitkeep",
        "src/application/.gitkeep",
        "src/bootstrap/modules/.gitkeep",
        "src/domain/.gitkeep",
        "src/infrastructure/persistence/.gitkeep",
        "src/infrastructure/security/crypto/.gitkeep",
        "src/presentation/http/api/v1/.gitkeep",
        "src/lib/apis/example.ts",
        "src/bootstrap/modules/feature-a.module.ts",
        "src/bootstrap/modules/feature-b.module.ts",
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
      deps: ["@nestjs/common"],
      noDevDeps: ["eslint-plugin-react-hooks"],
      contains: {
        "AGENTS.md": [".agents/skills/structure-ddd/SKILL.md"],
        "src/bootstrap/app.module.ts": ["APP_FILTER", "APP_INTERCEPTOR", "APP_PIPE"],
        "test/app.e2e-spec.ts": ["NodeAdapter", "NestNodeApplication"],
        "vitest.config.ts": ["**/*.e2e-spec.ts"],
      },
      check: (app) => {
        const biome = app.json<BiomeConfig>("biome.json");
        assert.equal(biome.root, undefined);
        assert.equal(biome.javascript?.parser?.unsafeParameterDecoratorsEnabled, true);
        assert.equal(biome.linter?.domains?.next, undefined);
      },
    },
    {
      name: "eslint",
      recipes: ["eslint"],
      exists: ["eslint.config.js"],
      absent: ["biome.json"],
      noDevDeps: ["eslint-plugin-react-hooks", "eslint-plugin-react-refresh"],
      contains: { "eslint.config.js": ["globals.node"] },
      excludes: { "eslint.config.js": ["eslint-plugin-react-hooks"] },
    },
    {
      name: "type-orm + biome",
      recipes: ["type-orm", "biome"],
      exists: [
        "src/infrastructure/persistence/typeorm/typeorm.module.ts",
        ".agents/skills/type-orm/SKILL.md",
      ],
      noDeps: ["better-sqlite3"],
      contains: {
        "src/bootstrap/app.module.ts": ["// import { TypeormPersistenceModule }"],
        "AGENTS.md": [".agents/skills/type-orm/SKILL.md"],
      },
      check: (app) => {
        const active = app.read("src/bootstrap/app.module.ts").replace(/\/\/[^\n]*/g, "");
        assert.doesNotMatch(active, /imports:\s*\[[^\]]*TypeormPersistenceModule/);
      },
    },
    {
      name: "mikro-orm",
      recipes: ["mikro-orm"],
      exists: ["src/infrastructure/persistence/mikro-orm/mikro-orm.module.ts"],
      contains: { "src/bootstrap/app.module.ts": ["// import { MikroOrmPersistenceModule }"] },
    },
    {
      name: "drizzle-orm",
      recipes: ["drizzle-orm"],
      exists: [
        "src/infrastructure/persistence/drizzle/drizzle.module.ts",
        "src/infrastructure/persistence/drizzle/drizzle.client.ts",
        "drizzle.config.ts",
      ],
      noDeps: ["better-sqlite3"],
    },
    {
      name: "prisma",
      recipes: ["prisma"],
      exists: [
        "src/infrastructure/persistence/prisma/prisma.module.ts",
        "src/infrastructure/persistence/prisma/prisma.client.ts",
        "prisma/schema.prisma",
        "prisma.config.ts",
      ],
      deps: ["@prisma/client"],
      devDeps: ["prisma"],
      contains: {
        "src/bootstrap/app.module.ts": ["// import { PrismaPersistenceModule }"],
        "AGENTS.md": [".agents/skills/prisma/SKILL.md"],
        "package.json": ['"db:generate": "prisma generate"'],
        "prisma/schema.prisma": ['provider = "postgresql"'],
        "prisma.config.ts": ["DATABASE_URL"],
      },
      check(app) {
        assert.doesNotMatch(app.read("prisma/schema.prisma"), /^\s*url\s*=/m);
      },
    },
  ],
  reject: [
    {
      name: "type-orm + drizzle-orm",
      recipes: ["type-orm", "drizzle-orm"],
      output: [/conflict/i, /orm/i],
    },
    {
      name: "prisma + drizzle-orm",
      recipes: ["prisma", "drizzle-orm"],
      output: [/conflict/i, /orm/i],
    },
    { name: "zustand (client)", recipes: ["zustand"], output: [/scope 'server'/] },
    { name: "storybook (client)", recipes: ["storybook"] },
  ],
});
