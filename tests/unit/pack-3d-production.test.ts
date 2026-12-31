import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { auditSkillDirectory } from "@zealakit/core/internal";

import {
  build3dScenePacket,
  buildCrossPack3dHandoff,
  execute3dRequest,
  EXPORT_TARGETS,
  generateBlenderBuildScript,
  generateGodotSceneSnippet,
  generateThreeLoaderSnippet,
  probe3dToolchains,
  resolveConfined3dOutDir,
  resolve3dProviderMode,
  validate3dSceneSpec,
  validateSafe3dArgs,
} from "../../packages/pack-3d/src/index.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_3D = path.join(REPO_ROOT, "packages/pack-3d/dist/cli.js");

function withTempDir(fn: (dir: string) => void | Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-3d-prod-"));
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}

describe("@zealakit/zlk-pack-3d production builder, providers & cross-pack handoff", () => {
  it("supports all 5 export targets, procedural bpy/Godot/Three builders, and cross-pack handoff", () => {
    for (const target of EXPORT_TARGETS) {
      const pkt = build3dScenePacket({
        title: "Dungeon Crate",
        exportTarget: target,
        outDir: "scenes/dungeon",
      });
      assert.equal(pkt.exportTarget, target);
      assert.deepEqual(validate3dSceneSpec(pkt.scene), []);
      const handoff = buildCrossPack3dHandoff(pkt, {
        outPrefix: "scenes/dungeon",
        exportTarget: target,
        licensesPath: "scenes/dungeon/licenses.json",
      });
      assert.equal(handoff.uxui.hudMarginPct, 5);
      assert.equal(handoff.multimedia.turntableAssetPath, pkt.scene.assets[0]!.path);
      assert.equal(handoff.coding.assetPath, pkt.scene.assets[0]!.path);
    }

    const godotPkt = build3dScenePacket({ profile: "godot4", exportTarget: "godot-tscn" });
    const py = generateBlenderBuildScript(godotPkt, { shape: "crate" });
    assert.match(py, /bpy\.ops\.export_scene\.gltf/);
    assert.match(py, /export_yup=True/);
    assert.equal(/subprocess|os\.system/.test(py), false);

    const tscn = generateGodotSceneSnippet(godotPkt);
    assert.match(tscn, /format=3/);
    assert.match(tscn, /Node3D/);

    const three = generateThreeLoaderSnippet(build3dScenePacket({ profile: "webgl-threejs" }));
    assert.match(three, /GLTFLoader/);
  });

  it("enforces provider resolution, safe shell:false arg validation, approval gate, and zero secret leaks", async () => {
    await withTempDir(async (dir) => {
      assert.equal(resolve3dProviderMode("auto", { env: {}, hasBlender: true }).mode, "local");
      assert.equal(resolve3dProviderMode("auto", { env: {}, hasBlender: false }).mode, "host");
      assert.equal(
        resolve3dProviderMode("auto", {
          env: { ZEALAKIT_3D_API_URL: "https://example.invalid/3d", ZEALAKIT_3D_API_KEY: "k" },
          hasBlender: false,
        }).mode,
        "api",
      );

      assert.equal(validateSafe3dArgs("sh", ["-c", "id"], dir).ok, false);
      assert.equal(validateSafe3dArgs("blender", ["--python-expr", "import os"], dir).ok, false);
      assert.equal(validateSafe3dArgs("blender", ["--enable-autoexec"], dir).ok, false);
      assert.equal(validateSafe3dArgs("blender", ["-P", "../evil.py"], dir).ok, false);
      assert.equal(
        validateSafe3dArgs("blender", ["--background", "--python", "3d-output/build_asset.py"], dir)
          .ok,
        true,
      );
      assert.throws(() => resolveConfined3dOutDir(dir, "../escape"));

      const pkt = build3dScenePacket({ outDir: "3d-output" });
      const outDir = path.join(dir, "3d-output");
      fs.mkdirSync(outDir, { recursive: true });

      const gated = await execute3dRequest(
        {
          cwd: dir,
          outDir,
          provider: "local",
          execute: true,
          yes: false,
          specArtifactPath: "3d-output/scene-spec.json",
          expectedOutputPath: "3d-output/assets/hero.glb",
          licensesPath: "3d-output/licenses.json",
          commandSpec: pkt.primaryCommandSpec,
          scene: pkt.scene,
          promptBrief: "Hero",
        },
        { hasBlender: true },
      );
      assert.equal(gated.status, "approval-required");

      const execOk = await execute3dRequest(
        {
          cwd: dir,
          outDir,
          provider: "local",
          execute: true,
          yes: true,
          specArtifactPath: "3d-output/scene-spec.json",
          expectedOutputPath: "3d-output/assets/hero.glb",
          licensesPath: "3d-output/licenses.json",
          commandSpec: pkt.primaryCommandSpec,
          scene: pkt.scene,
          promptBrief: "Hero",
        },
        {
          hasBlender: true,
          localRunner: () => ({
            ok: true,
            exitCode: 0,
            stdout: "exported",
            stderr: "",
            errors: [],
          }),
        },
      );
      assert.equal(execOk.status, "executed");
      assert.equal(execOk.auditReport?.verdict, "Pass");

      const yielded = await execute3dRequest(
        {
          cwd: dir,
          outDir,
          provider: "auto",
          execute: true,
          yes: true,
          specArtifactPath: "3d-output/scene-spec.json",
          expectedOutputPath: "3d-output/assets/hero.glb",
          licensesPath: "3d-output/licenses.json",
          promptBrief: "Hero",
          env: {},
        },
        { hasBlender: false },
      );
      assert.equal(yielded.status, "yielded-to-host");
      assert.equal(yielded.hostHandoff?.action, "yield-to-host");

      const apiRes = await execute3dRequest(
        {
          cwd: dir,
          outDir,
          provider: "api",
          execute: true,
          yes: true,
          specArtifactPath: "3d-output/scene-spec.json",
          expectedOutputPath: "3d-output/assets/hero.glb",
          licensesPath: "3d-output/licenses.json",
          promptBrief: "Hero",
          env: {
            ZEALAKIT_3D_API_URL: "https://example.invalid/v1/3d",
            ZEALAKIT_3D_API_KEY: "secret-3d-key",
          },
        },
        { fetchImpl: async () => new Response('{"job":"ok"}', { status: 200 }) },
      );
      assert.equal(apiRes.status, "executed");
      assert.equal(JSON.stringify(apiRes).includes("secret-3d-key"), false);
    });
  });

  it("writes multi-asset CLI bundles, enforces --require-licenses exit 3, probes godot, and passes skill audit", async () => {
    await withTempDir((dir) => {
      const probes = probe3dToolchains();
      assert.ok(probes.some((p) => p.tool === "blender"));
      assert.ok(probes.some((p) => p.tool === "godot"));

      const initRes = spawnSync(
        process.execPath,
        [
          CLI_3D,
          "plan",
          "--profile",
          "godot4",
          "--export",
          "godot-tscn",
          "--shape",
          "crate",
          "--game-asset",
          "--out-dir",
          "scenes/town",
          "--init",
          "--json",
        ],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(initRes.status, 0, initRes.stderr);
      assert.equal((JSON.parse(initRes.stdout) as { gameAsset?: boolean }).gameAsset, true);
      for (const rel of [
        "scenes/town/asset-spec.md",
        "scenes/town/scene-spec.json",
        "scenes/town/licenses.json",
        "scenes/town/handoff.json",
        "scenes/town/build_asset.py",
        "scenes/town/scene.tscn",
      ]) {
        assert.ok(fs.existsSync(path.join(dir, rel)), `Missing ${rel}`);
      }

      const valOk = spawnSync(
        process.execPath,
        [CLI_3D, "validate", "scenes/town/scene-spec.json", "--require-licenses", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(valOk.status, 0, valOk.stdout);

      fs.rmSync(path.join(dir, "scenes/town/licenses.json"));
      const valMissingLic = spawnSync(
        process.execPath,
        [CLI_3D, "validate", "scenes/town/scene-spec.json", "--require-licenses", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(valMissingLic.status, 3);

      const cliEscape = spawnSync(
        process.execPath,
        [CLI_3D, "plan", "--out-dir", "../escape", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(cliEscape.status, 3);

      // Regression: Python/Godot/Three injection escaping, --export fbx, --path=/etc, camera/renderTarget validation.
      const injPkt = build3dScenePacket({ outDir: 'a"+os.system("id")+"' });
      const injPy = generateBlenderBuildScript(injPkt, { shape: "cube" });
      assert.ok(injPy.includes('os.path.abspath("a\\"+os.system(\\"id\\")+\\"/assets/hero.glb")'));

      const fbxPkt = build3dScenePacket({ exportTarget: "fbx", outDir: "scenes/fbx" });
      assert.match(generateBlenderBuildScript(fbxPkt), /bpy\.ops\.export_scene\.fbx/);
      assert.equal(validateSafe3dArgs("godot", ["--headless", "--path=/etc"], dir).ok, false);
      assert.ok(
        validate3dSceneSpec({
          ...fbxPkt.scene,
          camera: { fov: 999 },
          renderTarget: { width: -1, mode: "bad" },
        }).length >= 2,
      );

      const skillAudit = auditSkillDirectory(path.join(REPO_ROOT, "packages/pack-3d/skills"));
      assert.equal(skillAudit.verdict, "pass");
      assert.equal(skillAudit.findings.length, 0);
    });
  });
});
