import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  ECOSYSTEMS,
  planAddRecipes,
  scaffoldProject,
  withDefaultRecipes,
} from "@zealakit/core/internal";

import {
  detectRustEnvironment,
  isValidRustProjectName,
  rustManifestAdapter,
  templateList,
} from "../../packages/ecosystem-rust/src/index.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-rust-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;

async function generateRust(templateId: string): Promise<string> {
  const scope =
    templateId === "rust-service"
      ? "server"
      : templateId === "rust-desktop"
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
  it("registers rust in ECOSYSTEMS and exposes all 5 templates", () => {
    assert.ok(ECOSYSTEMS.includes("rust"));
    assert.deepEqual(
      templateList.map((t) => t.id),
      ["rust-file-io", "rust-cli-worker", "rust-service", "rust-wasm-core", "rust-desktop"],
    );
    assert.equal(isValidRustProjectName("rust-file-io"), true);
    assert.equal(isValidRustProjectName("123bad"), false);
  });

  it("scaffolds all 5 lean Rust templates with native snake_case files and non-DDD structure skills", async () => {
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
        "rust-service",
        [
          "Cargo.toml",
          "src/main.rs",
          "src/error.rs",
          "src/routes.rs",
          "src/services.rs",
          "src/repositories.rs",
        ],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-wasm-core",
        ["Cargo.toml", "src/lib.rs", "src/core.rs", "src/bindings.rs"],
        ".agents/skills/structure/SKILL.md",
      ],
      [
        "rust-desktop",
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
