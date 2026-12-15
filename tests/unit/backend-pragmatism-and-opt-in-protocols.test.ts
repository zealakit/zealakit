import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  getAllRecipes,
  PACKAGE_ROOT,
  resolveEcosystemRecipeAlias,
  STEPS_BY_SCOPE,
} from "@zealakit/core/internal";

import { RECIPE_PROMPT_GROUPS } from "../../packages/core/src/constants/prompt-groups.js";

const BACKEND_WORKER_TEMPLATES = [
  "templates/node/hono",
  "templates/node/nest",
  "templates/go/stdlib-api",
  "templates/go/gin-api",
  "templates/go/stdlib-worker",
  "templates/python/fastapi-api",
  "templates/python/python-worker",
  "templates/rust/rust-axum-api",
  "templates/rust/rust-actix-api",
  "templates/rust/rust-cli-worker",
] as const;

const PROMPT_TEMPLATE_LOCALES = [
  "de-DE",
  "en-US",
  "es-ES",
  "fr-FR",
  "ja-JP",
  "lo-LA",
  "ru-RU",
  "vi-VN",
  "zh-CN",
] as const;

function collectFilesNamed(rootDir: string, targetName: string): string[] {
  const hits: string[] = [];
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (
        entry.name === "node_modules" ||
        entry.name === "__pycache__" ||
        entry.name === "target"
      ) {
        continue;
      }
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.name === targetName) {
        hits.push(path.relative(PACKAGE_ROOT, fullPath));
      }
    }
  }
  return hits;
}

describe("backend pragmatism and opt-in protocols", () => {
  it("omits PROTOCOLS_STEP from interactive wizards while keeping all 19 protocol recipes opt-in via CLI/add", () => {
    assert.equal(
      (RECIPE_PROMPT_GROUPS as readonly string[]).includes("protocols"),
      false,
      "RECIPE_PROMPT_GROUPS must not expose 'protocols'",
    );

    for (const scope of ["client", "hybrid", "server", "infrastructure"] as const) {
      const hasProtocolsStep = STEPS_BY_SCOPE[scope].some(
        (step) => step.kind === "multiselect" && (step.promptGroup as string) === "protocols",
      );
      assert.equal(hasProtocolsStep, false, `${scope} wizard must not prompt protocols by default`);
    }

    const protocolRecipes = getAllRecipes().filter((recipe) => recipe.category === "protocol");
    assert.equal(protocolRecipes.length, 19);
    for (const recipe of protocolRecipes) {
      assert.equal(recipe.exclusive, false, `${recipe.id} must be non-exclusive`);
      assert.notEqual(recipe.default, true, `${recipe.id} must not be default`);
      assert.equal(recipe.promptGroup, undefined, `${recipe.id} must not set promptGroup`);
    }

    assert.equal(resolveEcosystemRecipeAlias("grpc", "rust"), "grpc-rust");
    assert.equal(resolveEcosystemRecipeAlias("eventbus", "node"), "eventbus-node");
    assert.equal(resolveEcosystemRecipeAlias("eventbus-redis", "go"), "eventbus-redis-go");
    assert.equal(resolveEcosystemRecipeAlias("realtime", "python"), "realtime-python");
    assert.equal(resolveEcosystemRecipeAlias("graphql", "node"), "graphql-node");
  });

  it("has zero .gitkeep stub files across all 10 backend and worker templates", () => {
    for (const relTemplateDir of BACKEND_WORKER_TEMPLATES) {
      const absDir = path.join(PACKAGE_ROOT, relTemplateDir);
      const gitkeeps = collectFilesNamed(absDir, ".gitkeep");
      assert.deepEqual(gitkeeps, [], `${relTemplateDir} must not contain .gitkeep stubs`);
    }

    for (const emptyInit of [
      "src/app/domain/__init__.py",
      "src/app/application/__init__.py",
      "src/app/infrastructure/__init__.py",
      "src/app/infrastructure/persistence/__init__.py",
      "src/app/presentation/http/api/__init__.py",
      "src/app/presentation/http/api/v1/__init__.py",
    ]) {
      assert.equal(
        fs.existsSync(path.join(PACKAGE_ROOT, "templates/python/fastapi-api", emptyInit)),
        false,
        `fastapi-api base template must not pre-create empty ${emptyInit}`,
      );
    }
  });

  it("keeps 6-guardrail and 11-section parity across all 9 prompt-templates locale files", () => {
    for (const locale of PROMPT_TEMPLATE_LOCALES) {
      const filePath = path.join(
        PACKAGE_ROOT,
        "docs/prompt-templates",
        `prompt-templates.${locale}.md`,
      );
      const content = fs.readFileSync(filePath, "utf8");
      const sectionMatches = content.match(/^## \d+\. /gm) ?? [];
      assert.equal(sectionMatches.length, 11, `${locale} should have 11 numbered sections`);
      assert.match(
        content,
        /^6\. \*\*.*\*\*/m,
        `${locale} should include the 6th modular-monolith opt-in guardrail`,
      );
    }
  });
});
