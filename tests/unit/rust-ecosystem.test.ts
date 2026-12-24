import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  checkProjectStructure,
  ECOSYSTEMS,
  getInfo,
  getTemplate,
  planAddRecipes,
  scaffoldProject,
  withDefaultRecipes,
} from "@zealakit/core/internal";

import {
  detectRustEnvironment,
  isValidRustProjectName,
  rustManifestAdapter,
  templateList,
} from "../../packages/pack-coding/ecosystems/rust/src/index.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-rust-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;

async function generateRust(templateId: string): Promise<string> {
  const scope =
    templateId === "rust-axum-api" || templateId === "rust-actix-api"
      ? "server"
      : templateId === "rust-tauri-app" || templateId === "rust-gpui-app"
        ? "client"
        : "infrastructure";
  return scaffoldProject(
    {
      projectName: `rust_app_${++counter}`,
      templateId,
      recipeIds: withDefaultRecipes(scope, [], "rust"),
    },
    path.join(workRoot, `case-${counter}`),
  );
}

describe("Rust ecosystem", () => {
  it("registers rust in ECOSYSTEMS and exposes all 10 templates", () => {
    assert.ok(ECOSYSTEMS.includes("rust"));
    assert.deepEqual(
      templateList.map((t) => t.id),
      [
        "rust-file-io",
        "rust-cli-worker",
        "rust-axum-api",
        "rust-actix-api",
        "rust-wasm-core",
        "rust-tauri-app",
        "rust-gpui-app",
        "rust-embedded-mcu",
        "rust-esp-app",
        "rust-edge-linux",
      ],
    );
    assert.equal(
      templateList.some((t) => t.id === "rust-tauri-desktop"),
      false,
    );
    assert.equal(isValidRustProjectName("rust-file-io"), true);
    assert.equal(isValidRustProjectName("rust-tauri-app"), true);
    assert.equal(isValidRustProjectName("rust-gpui-app"), true);
    assert.equal(isValidRustProjectName("rust-embedded-mcu"), true);
    assert.equal(isValidRustProjectName("rust-esp-app"), true);
    assert.equal(isValidRustProjectName("rust-edge-linux"), true);
    assert.equal(isValidRustProjectName("123bad"), false);

    const info = getInfo({ ecosystem: "rust" });
    const byId = new Map(info.data.templates.map((t) => [t.id, t]));
    assert.equal(byId.get("rust-file-io")?.runtime, "std");
    assert.equal(byId.get("rust-cli-worker")?.runtime, "std");
    assert.equal(byId.get("rust-axum-api")?.runtime, "std");
    assert.equal(byId.get("rust-actix-api")?.runtime, "std");
    assert.equal(byId.get("rust-wasm-core")?.runtime, "no_std+std");
    assert.equal(byId.get("rust-tauri-app")?.runtime, "std");
    assert.equal(byId.get("rust-gpui-app")?.runtime, "std");
    assert.equal(byId.get("rust-embedded-mcu")?.scope, "infrastructure");
    assert.equal(byId.get("rust-embedded-mcu")?.runtime, "no_std");
    assert.equal(byId.get("rust-esp-app")?.scope, "infrastructure");
    assert.equal(byId.get("rust-esp-app")?.runtime, "no_std+std");
    assert.equal(byId.get("rust-edge-linux")?.scope, "infrastructure");
    assert.equal(byId.get("rust-edge-linux")?.runtime, "std");
    assert.equal(getTemplate("rust-tauri-desktop")?.id, "rust-tauri-app");
  });

  it("scaffolds all 10 lean Rust templates with native snake_case files and non-DDD structure skills", async () => {
    const cases: Array<[string, string[], string]> = [
      [
        "rust-file-io",
        ["Cargo.toml", "src/lib.rs", "src/error.rs", "src/guards.rs", "src/stream.rs"],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-cli-worker",
        ["Cargo.toml", "src/main.rs", "src/cli.rs", "src/core.rs", "src/adapters.rs"],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-axum-api",
        [
          "Cargo.toml",
          "src/lib.rs",
          "src/main.rs",
          "src/config.rs",
          "src/error.rs",
          "src/domain/mod.rs",
          "src/application/health_service.rs",
          "src/infrastructure/health_repository.rs",
          "src/presentation/http/mod.rs",
          "src/presentation/http/envelope.rs",
          "src/presentation/http/error_handler.rs",
          "src/presentation/http/validation.rs",
          "src/presentation/http/auth.rs",
          "src/presentation/http/request_logging.rs",
          "tests/http_lifecycle.rs",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-actix-api",
        [
          "Cargo.toml",
          "src/lib.rs",
          "src/main.rs",
          "src/config.rs",
          "src/error.rs",
          "src/domain/mod.rs",
          "src/application/health_service.rs",
          "src/infrastructure/health_repository.rs",
          "src/presentation/http/mod.rs",
          "src/presentation/http/envelope.rs",
          "src/presentation/http/error_handler.rs",
          "src/presentation/http/validation.rs",
          "src/presentation/http/auth.rs",
          "src/presentation/http/request_logging.rs",
          "tests/http_lifecycle.rs",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-wasm-core",
        ["Cargo.toml", "src/lib.rs", "src/core.rs", "src/bindings.rs"],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-tauri-app",
        [
          "src-tauri/Cargo.toml",
          "src-tauri/tauri.conf.json",
          "src-tauri/src/lib.rs",
          "src-tauri/src/core/mod.rs",
          "src-tauri/src/commands/mod.rs",
          "src-tauri/src/adapters/mod.rs",
          "src/lib/desktop-bridge.ts",
        ],
        ".agents/skills/desktop-structure/SKILL.md",
      ],
      [
        "rust-gpui-app",
        ["Cargo.toml", "src/main.rs", "README.md", "AGENTS.md", ".env.example"],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-embedded-mcu",
        [
          "Cargo.toml",
          "README.md",
          "build.rs",
          "memory.x",
          "Embed.toml",
          "src/lib.rs",
          "src/core.rs",
          "src/main.rs",
          "AGENTS.md",
          ".env.example",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-esp-app",
        [
          "Cargo.toml",
          "README.md",
          "sdkconfig.defaults",
          "src/lib.rs",
          "src/core.rs",
          "src/main.rs",
          "AGENTS.md",
          ".env.example",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-edge-linux",
        [
          "Cargo.toml",
          "README.md",
          "src/lib.rs",
          "src/core.rs",
          "src/adapters.rs",
          "src/main.rs",
          "AGENTS.md",
          ".env.example",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
    ];

    for (const [templateId, expectedFiles, structureSkill] of cases) {
      const dir = await generateRust(templateId);
      assert.ok(fs.existsSync(path.join(dir, "zealakit.json")));
      assert.equal(fs.existsSync(path.join(dir, "zealakit.workspace.json")), false);
      assert.ok(fs.existsSync(path.join(dir, structureSkill)), `missing ${structureSkill}`);
      const skillText = fs.readFileSync(path.join(dir, structureSkill), "utf-8");
      for (const heading of [
        "## 1. Canonical Directory Layout",
        "## 2. Dependency Direction Matrix",
        "## 3. Growth & File-Splitting Rules",
        "## 4. Boundary Data Contracts",
        "## 5. Config & Test Mirroring",
      ]) {
        assert.ok(skillText.includes(heading), `${templateId} missing ${heading}`);
      }
      assert.equal(fs.existsSync(path.join(dir, ".agents/skills/structure-ddd")), false);
      assert.equal(fs.existsSync(path.join(dir, ".agents/skills/design-patterns")), false);
      assert.equal(fs.existsSync(path.join(dir, ".agents/skills/system-design")), false);
      for (const rel of expectedFiles) {
        assert.ok(fs.existsSync(path.join(dir, rel)), `missing ${rel} in ${templateId}`);
      }
      assert.deepEqual(
        rustManifestAdapter.validateOutput(dir, {
          projectName: "test",
          templateId,
          recipeIds: [],
        }),
        [],
      );
      const structReport = checkProjectStructure(dir);
      assert.equal(
        structReport.summary.errors,
        0,
        `${templateId}: ${JSON.stringify(structReport.diagnostics)}`,
      );
      if (templateId === "rust-gpui-app") {
        const cargoToml = fs.readFileSync(path.join(dir, "Cargo.toml"), "utf-8");
        assert.match(cargoToml, /\bgpui\s*=/);
        assert.match(cargoToml, /\bgpui_platform\s*=/);
        assert.match(cargoToml, /font-kit/);
        assert.match(cargoToml, /target_os = "linux"/);
        assert.match(cargoToml, /wayland/);
        assert.match(cargoToml, /x11/);
        assert.match(cargoToml, /\[patch\.crates-io\]/);
        const mainRs = fs.readFileSync(path.join(dir, "src/main.rs"), "utf-8");
        assert.match(mainRs, /gpui_platform::application\(\)/);
        assert.match(mainRs, /AppContext/);
        assert.match(mainRs, /InteractiveElement/);
        assert.match(mainRs, /StatefulInteractiveElement/);
        assert.match(mainRs, /cx\.open_window/);
        assert.match(mainRs, /cx\.notify\(\)/);
        const readme = fs.readFileSync(path.join(dir, "README.md"), "utf-8");
        assert.match(readme, /Apache-2\.0/);
        assert.match(readme, /pre-1\.0/i);
        assert.match(readme, /rustup update stable/);
      }
      if (
        templateId === "rust-embedded-mcu" ||
        templateId === "rust-esp-app" ||
        templateId === "rust-edge-linux"
      ) {
        assert.equal(
          fs.existsSync(path.join(dir, "recipe.json")),
          false,
          `${templateId} must not leak recipe.json into generated projects`,
        );
        const cargoToml = fs.readFileSync(path.join(dir, "Cargo.toml"), "utf-8");
        const expectedLib =
          templateId === "rust-embedded-mcu"
            ? "embedded_core"
            : templateId === "rust-esp-app"
              ? "esp_core"
              : "edge_core";
        assert.match(cargoToml, new RegExp(`\\[lib\\][\\s\\S]*name\\s*=\\s*"${expectedLib}"`));
        const mainRs = fs.readFileSync(path.join(dir, "src/main.rs"), "utf-8");
        assert.match(mainRs, new RegExp(`use\\s+${expectedLib}::`));
        if (templateId !== "rust-edge-linux") {
          assert.match(
            cargoToml,
            new RegExp(`\\[\\[bin\\]\\][\\s\\S]*name\\s*=\\s*"${path.basename(dir)}"`),
          );
        }
      }
    }
  });

  it("passes zealakit check and ships populated HTTP lifecycle primitives on both Axum and Actix Web", async () => {
    for (const templateId of ["rust-axum-api", "rust-actix-api"] as const) {
      const dir = await generateRust(templateId);
      const report = checkProjectStructure(dir);
      assert.equal(
        report.summary.errors,
        0,
        `${templateId}: ${JSON.stringify(report.diagnostics)}`,
      );
      assert.equal(fs.existsSync(path.join(dir, "src/presentation/http/.gitkeep")), false);
      const cargoToml = fs.readFileSync(path.join(dir, "Cargo.toml"), "utf-8");
      if (templateId === "rust-axum-api") {
        assert.match(cargoToml, /\baxum\b/);
        assert.match(cargoToml, /\btower-http\b/);
      } else {
        assert.match(cargoToml, /\bactix-web\b/);
        assert.match(cargoToml, /\bactix-rt\b/);
      }
      const envExample = fs.readFileSync(path.join(dir, ".env.example"), "utf-8");
      assert.ok(envExample.includes("DATABASE_URL=\n"));
      assert.equal(envExample.includes("dev-local-token"), false);
    }
  });

  it("scaffolds sqlx and sea-orm on both rust-axum-api and rust-actix-api with DDD boundaries and passes zealakit check", async () => {
    for (const templateId of ["rust-axum-api", "rust-actix-api"] as const) {
      for (const recipeId of ["sqlx", "sea-orm"] as const) {
        const dir = await scaffoldProject(
          {
            projectName: `db_${templateId}_${recipeId}`.replace(/-/g, "_"),
            templateId,
            recipeIds: [recipeId],
          },
          path.join(workRoot, `db-${templateId}-${recipeId}`),
        );

        const report = checkProjectStructure(dir);
        assert.equal(
          report.summary.errors,
          0,
          `${templateId}+${recipeId}: ${JSON.stringify(report.diagnostics)}`,
        );
        assert.ok(fs.existsSync(path.join(dir, "docker-compose.yml")));
        assert.ok(fs.existsSync(path.join(dir, "migrations/0001_init.sql")));
        assert.ok(fs.existsSync(path.join(dir, "src/infrastructure/database.rs")));

        const compose = fs.readFileSync(path.join(dir, "docker-compose.yml"), "utf-8");
        assert.match(compose, /postgres:17-alpine/);
        assert.match(compose, /pg_isready/);

        const cargoToml = fs.readFileSync(path.join(dir, "Cargo.toml"), "utf-8");
        assert.match(cargoToml, new RegExp(`\\b${recipeId}\\b`));

        const domainSrc = fs.readFileSync(path.join(dir, "src/domain/mod.rs"), "utf-8");
        assert.equal(domainSrc.includes("sqlx"), false);
        assert.equal(domainSrc.includes("sea_orm"), false);

        const configSrc = fs.readFileSync(path.join(dir, "src/config.rs"), "utf-8");
        assert.equal(configSrc.includes("data/app.db"), false);
        assert.equal(configSrc.includes("localhost"), false);
      }
    }
  });

  it("scaffolds rust-auth on both rust-axum-api and rust-actix-api with DDD auth boundaries and passes zealakit check", async () => {
    for (const templateId of ["rust-axum-api", "rust-actix-api"] as const) {
      const dir = await scaffoldProject(
        {
          projectName: `auth_${templateId}`.replace(/-/g, "_"),
          templateId,
          recipeIds: ["rust-auth"],
        },
        path.join(workRoot, `auth-${templateId}`),
      );

      const report = checkProjectStructure(dir);
      assert.equal(
        report.summary.errors,
        0,
        `${templateId}+rust-auth: ${JSON.stringify(report.diagnostics)}`,
      );
      assert.ok(fs.existsSync(path.join(dir, "src/domain/auth.rs")));
      assert.ok(fs.existsSync(path.join(dir, "src/application/auth_service.rs")));
      assert.ok(fs.existsSync(path.join(dir, "src/infrastructure/auth_jwt.rs")));
      assert.ok(fs.existsSync(path.join(dir, "src/presentation/http/auth_routes.rs")));

      const domainAuth = fs.readFileSync(path.join(dir, "src/domain/auth.rs"), "utf-8");
      assert.equal(domainAuth.includes("argon2"), false);
      assert.equal(domainAuth.includes("jsonwebtoken"), false);

      const envExample = fs.readFileSync(path.join(dir, ".env.example"), "utf-8");
      assert.ok(envExample.includes("JWT_SECRET=\n"));
      assert.equal(envExample.includes("dev-local-jwt-secret"), false);
    }
  });

  it("attaches tauri-shell to an existing web project without duplicating UI code", async () => {
    const webDir = await scaffoldProject(
      {
        projectName: "existing-web",
        templateId: "vite-react",
        recipeIds: withDefaultRecipes("client", []),
      },
      path.join(workRoot, "web-plus-tauri"),
    );

    const plan = planAddRecipes(webDir, ["tauri-shell"]);
    assert.deepEqual(plan.blockers, []);
    applyAddPlan(plan);

    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/Cargo.toml")));
    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/build.rs")));
    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/capabilities/default.json")));
    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/src/core/mod.rs")));
    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/src/commands/mod.rs")));
    assert.ok(fs.existsSync(path.join(webDir, "src-tauri/src/adapters/mod.rs")));
    assert.ok(fs.existsSync(path.join(webDir, "src/lib/desktop-bridge.ts")));
    assert.ok(fs.existsSync(path.join(webDir, ".agents/skills/desktop-structure/SKILL.md")));

    const cargoToml = fs.readFileSync(path.join(webDir, "src-tauri/Cargo.toml"), "utf-8");
    assert.match(cargoToml, /\btauri\b/);
    assert.match(cargoToml, /\btauri-build\b/);
    const libRs = fs.readFileSync(path.join(webDir, "src-tauri/src/lib.rs"), "utf-8");
    assert.match(libRs, /tauri::Builder::default\(\)/);
    assert.match(libRs, /tauri::generate_context!\(\)/);

    const tauriConf = JSON.parse(
      fs.readFileSync(path.join(webDir, "src-tauri/tauri.conf.json"), "utf-8"),
    ) as { build: { devUrl: string; frontendDist: string } };
    assert.equal(tauriConf.build.devUrl, "http://localhost:5173");
    assert.equal(tauriConf.build.frontendDist, "../dist");

    const pkg = JSON.parse(fs.readFileSync(path.join(webDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    assert.ok(pkg.dependencies["@tauri-apps/api"]);
    assert.ok(pkg.devDependencies["@tauri-apps/cli"]);

    const bridge = fs.readFileSync(path.join(webDir, "src/lib/desktop-bridge.ts"), "utf-8");
    assert.ok(bridge.includes("isDesktopRuntime"));
  });

  it("detects rustc/cargo cleanly with mock probes", async () => {
    const report = await detectRustEnvironment({
      resolveExecutable: (name) => `/usr/local/bin/${name}`,
      runCommand: async (file) => ({
        exitCode: 0,
        stdout: file.endsWith("rustc") ? "rustc 1.84.0" : "cargo 1.84.0",
        stderr: "",
        timedOut: false,
      }),
    });
    assert.equal(report.status, "ready");
    assert.equal(report.rustc.version, "1.84.0");
    assert.equal(report.cargo.version, "1.84.0");
  });
});
