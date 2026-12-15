import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { getTemplate } from "@zealakit/core/internal";

import { expectRejected, scaffold } from "../helpers/scaffold.js";

describe("stdlib-api template", () => {
  it("is registered as a Go server template", () => {
    const template = getTemplate("stdlib-api");
    assert.ok(template);
    assert.equal(template.ecosystem, "go");
    assert.equal(template.scope, "server");
    assert.equal(template.path, "go/stdlib-api");
    assert.equal(template.devCommand, "make run");
  });

  it("scaffolds a stdlib Go API without package.json", async () => {
    const app = await scaffold("stdlib-api", []);
    assert.ok(app.exists("go.mod"));
    assert.ok(app.exists("cmd/api/main.go"));
    assert.ok(app.exists("internal/bootstrap/app.go"));
    assert.ok(app.exists("internal/presentation/http/handler/health.go"));
    assert.ok(app.exists("internal/presentation/http/router.go"));
    assert.ok(app.exists("internal/presentation/http/middleware/auth.go"));
    assert.ok(app.exists("internal/presentation/http/middleware/error_handler.go"));
    assert.ok(app.exists("internal/presentation/http/request/decode.go"));
    assert.ok(app.exists("internal/presentation/http/respond/respond.go"));
    assert.ok(app.exists("internal/presentation/http/lifecycle_test.go"));
    assert.ok(app.exists("AGENTS.md"));
    assert.ok(app.exists(".agents/skills/structure-ddd/SKILL.md"));
    assert.ok(app.exists(".agents/skills/go-stdlib/SKILL.md"));
    assert.ok(!app.exists("package.json"));

    for (const removed of [
      "pkg/.gitkeep",
      "tests/.gitkeep",
      "internal/presentation/http/handler/hello.go",
      "internal/bootstrap/featurea.go",
      "internal/domain/featurea",
      "internal/application/featurea",
      "internal/infrastructure/persistence/featurea",
      "internal/presentation/http/api/v1/featurea",
      ".agents/skills/structure-ddd/references/feature-a-walkthrough.md",
    ]) {
      assert.ok(!app.exists(removed), `${removed} placeholder must not exist`);
    }

    for (const leaked of ["overlays", "shared", "scaffold", "pnpm-workspace.yaml"]) {
      assert.ok(!app.exists(leaked), `${leaked} must not leak`);
    }

    const goMod = app.read("go.mod");
    assert.match(goMod, new RegExp(`^module example\\.com/${path.basename(app.dir)}$`, "m"));

    if (app.exists(".agents")) {
      const cursor = path.join(app.dir, ".cursor");
      assert.ok(fs.lstatSync(cursor).isSymbolicLink());
      assert.equal(fs.readlinkSync(cursor), ".agents");
    }
  });

  it("rejects TypeScript recipes that lack a stdlib-api overlay", () => {
    expectRejected("stdlib-api", ["biome"]);
    expectRejected("stdlib-api", ["type-orm"]);
  });

  it("scaffolds go-auth on stdlib-api with DDD layers and JWT_SECRET hygiene", async () => {
    const app = await scaffold("stdlib-api", ["go-auth"]);
    assert.ok(app.exists("internal/domain/auth/types.go"));
    assert.ok(app.exists("internal/application/auth/service.go"));
    assert.ok(app.exists("internal/infrastructure/security/auth_security.go"));
    assert.ok(app.exists("internal/presentation/http/handler/auth.go"));
    assert.match(app.read("internal/presentation/http/router.go"), /\/api\/v1\/auth\/me/);
    assert.match(app.read(".env.example"), /^JWT_SECRET=$/m);
    assert.doesNotMatch(app.read(".env.example"), /dev-local-jwt-secret/);
  });
});
