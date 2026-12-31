import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  auditSkillDirectory,
  buildStagePacket,
  resolveYieldDecision,
} from "@zealakit/core/internal";
import { resolveInstalledSatellite } from "@zealakit/zlk-sdk/satellite";

import {
  audit3dBudget,
  build3dScenePacket,
  EXPORT_PROFILES,
  validate3dSceneSpec,
} from "../../packages/pack-3d/src/index.js";
import {
  buildAudioSpecPacket,
  buildImageSpecPacket,
  buildVideoPlanPacket,
  evaluateMediaQa,
  executeMediaRequest,
  parseSpriteGrid,
  resolveConfinedOutDir,
  resolveProviderMode,
  validateMultimediaPlan,
  validateSafeMediaArgs,
} from "../../packages/pack-multimedia/src/index.js";
import { analyzeUxDocument } from "../../packages/pack-uxui/src/index.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-packs-full-"));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("@zealakit/zlk-pack-multimedia & @zealakit/zlk-pack-3d real implementations", () => {
  it("generates schema-valid image, video, and audio packets and enforces QA gate verdicts", () => {
    const mediaSchema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/pack-multimedia-plan.schema.json"), "utf-8"),
    ) as Record<string, unknown>;

    const image = buildImageSpecPacket({ title: "Hero", aspectRatio: "16:9" });
    assert.equal(image.dimensions.width, 1920);
    assert.equal(image.approvalRequired, true);
    assert.ok(image.consistencyRules.length >= 2);

    const video = buildVideoPlanPacket({ title: "Launch", durationSec: 60, wpm: 150 });
    assert.deepEqual(validateMultimediaPlan(video.plan), []);
    assert.deepEqual(validateJsonSchema(video.plan, mediaSchema), []);
    assert.ok(video.ffmpegDryRunCommands.length >= 2);

    const audio = buildAudioSpecPacket({ title: "VO", durationSec: 60, wpm: 140 });
    assert.equal(audio.estimatedWordBudget, 140);
    assert.equal(audio.loudnessTarget.lufs, -14);
    assert.ok(audio.cueSheet.length >= 3);

    // Rejects prototype keys, bad duration, and unapproved plans.
    assert.ok(validateMultimediaPlan({ ...video.plan, approvalRequired: false }).length > 0);
    assert.ok(validateMultimediaPlan(JSON.parse('{"__proto__":{"a":1}}')).length > 0);
    assert.ok(
      validateMultimediaPlan({
        ...video.plan,
        shots: [{ id: "bad", durationSec: -1, description: "neg" }],
      }).length > 0,
    );

    // Deterministic R/Y/G QA gate.
    assert.equal(
      evaluateMediaQa({
        lufs: -14,
        truePeakDb: -1.5,
        avSyncDriftMs: 12,
        durationSec: 45,
        expectedDurationSec: 45,
        licenseEntriesComplete: true,
      }).verdict,
      "green",
    );
    assert.equal(evaluateMediaQa({ lufs: -16.0, truePeakDb: -1.2 }).verdict, "yellow");
    const red = evaluateMediaQa({ lufs: -8.0, licenseEntriesComplete: false });
    assert.equal(red.verdict, "red");
    assert.equal(red.copyToFinalAllowed, false);
  });

  it("generates schema-valid 3D scene packets across export profiles and audits budgets", () => {
    const sceneSchema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/pack-3d-scene.schema.json"), "utf-8"),
    ) as Record<string, unknown>;

    for (const profile of Object.keys(EXPORT_PROFILES)) {
      const pkt = build3dScenePacket({ profile, renderer: "blender", title: "Demo" });
      assert.deepEqual(validate3dSceneSpec(pkt.scene), []);
      assert.deepEqual(validateJsonSchema(pkt.scene, sceneSchema), []);
      assert.equal(audit3dBudget(pkt.scene).verdict, "Pass");
    }

    const highPoly = build3dScenePacket({ profile: "webgl-threejs" });
    highPoly.scene.budget.maxTriangles = 500_000;
    assert.equal(audit3dBudget(highPoly.scene).verdict, "Warn");

    const traversal = build3dScenePacket();
    traversal.scene.assets[0]!.path = "../escape.glb";
    assert.equal(audit3dBudget(traversal.scene).verdict, "Fail");
  });

  it("runs built pack-multimedia and pack-3d CLI subcommands and validates written artifacts", () => {
    withTempDir((dir) => {
      const mmCli = path.join(REPO_ROOT, "packages/pack-multimedia/dist/cli.js");
      const p3dCli = path.join(REPO_ROOT, "packages/pack-3d/dist/cli.js");

      const imageRes = spawnSync(process.execPath, [mmCli, "image", "--init", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(imageRes.status, 0, imageRes.stderr);
      assert.equal((JSON.parse(imageRes.stdout) as { ok: boolean }).ok, true);
      assert.ok(fs.existsSync(path.join(dir, "media-output/images/image-spec.md")));

      const videoRes = spawnSync(process.execPath, [mmCli, "video", "--init", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(videoRes.status, 0, videoRes.stderr);
      const valVideo = spawnSync(
        process.execPath,
        [mmCli, "video", "validate", "media-output/storyboard.json", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(valVideo.status, 0, valVideo.stderr);

      const audioRes = spawnSync(process.execPath, [mmCli, "audio", "--init", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(audioRes.status, 0, audioRes.stderr);
      assert.ok(fs.existsSync(path.join(dir, "media-output/audio/cue-sheet.json")));

      const p3dRes = spawnSync(
        process.execPath,
        [p3dCli, "plan", "--profile", "godot4", "--init", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(p3dRes.status, 0, p3dRes.stderr);
      const audit3d = spawnSync(
        process.execPath,
        [p3dCli, "audit", "3d-output/scene-spec.json", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(audit3d.status, 0, audit3d.stderr);
      assert.equal((JSON.parse(audit3d.stdout) as { verdict: string }).verdict, "Pass");
    });
  });

  it("enforces UX breakpoints/touch-target rules, passes skill audits, and redirects removed aliases to analyze", () => {
    const uxDoc = [
      "---",
      "schemaVersion: 1",
      "docType: ux-spec",
      "id: UX-10",
      "title: Controls",
      "status: active",
      "surfaceMode: operate",
      "---",
      "",
      "## Overview & Surface Context",
      "Compact toolbar.",
      "## Design Tokens",
      "Tokens.",
      "## Component & Slot Map",
      "Icon button height 28px.",
      "## State Matrix",
      "default, loading, empty, error, validation, permission-denied, overflow.",
      "## Accessibility & Keyboard",
      "Keyboard ready.",
      "## Microcopy & Flows",
      "Save changes.",
    ].join("\n");
    const uxResult = analyzeUxDocument({
      relativePath: "docs/product/uxui-spec.md",
      content: uxDoc,
    });
    const codes = new Set(uxResult.slopFindings.map((f) => f.code));
    assert.ok(codes.has("UX_SLOP_MISSING_BREAKPOINTS"));
    assert.ok(codes.has("UX_A11Y_TOUCH_TARGET"));

    for (const rel of [
      "packages/pack-multimedia/skills",
      "packages/pack-3d/skills",
      "packages/pack-uxui/skills",
      "skills/media",
      "skills/progressive/analyze",
      "skills/progressive/plan",
      "skills/progressive/review",
    ]) {
      const report = auditSkillDirectory(path.join(REPO_ROOT, rel));
      assert.equal(report.verdict, "pass", `Audit failed for ${rel}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }

    // Removed aliases direct users to `zealakit analyze`.
    const oldRes = spawnSync(
      process.execPath,
      [path.join(REPO_ROOT, "dist/index.js"), "brainstorm"],
      { encoding: "utf-8", env: { ...process.env, XDG_CONFIG_HOME: "/tmp/zk-alias-msg" } },
    );
    assert.equal(oldRes.status, 2);
    assert.match(oldRes.stderr + oldRes.stdout, /zealakit analyze --focus brd/);

    // resolveInstalledSatellite ignores ambient NODE_PATH leakage.
    withTempDir((fakeStore) => {
      const res = resolveInstalledSatellite("multimedia", {
        fromMetaUrl: import.meta.url,
        userToolsDir: fakeStore,
      });
      assert.equal(res.ok, false);
    });
  });

  it("discovers adaptive multi-doc inputs, multi-page UX specs, and records missing inputs as assumptions", () => {
    withTempDir((dir) => {
      const emptyPacket = buildStagePacket(
        "plan",
        dir,
        resolveYieldDecision({ stage: "plan", configMode: "auto" }),
      );
      assert.equal(emptyPacket.discoveredInputs.missingInputs.length, 2);
      assert.ok(emptyPacket.assumptions.some((a) => a.includes("[ASSUMPTION]")));

      fs.mkdirSync(path.join(dir, "docs/product/uxui"), { recursive: true });
      fs.writeFileSync(path.join(dir, "docs/product/brd.md"), "# BRD\n");
      fs.writeFileSync(path.join(dir, "docs/product/prd.md"), "# PRD\n");
      fs.writeFileSync(path.join(dir, "docs/product/plan-auth.md"), "# Auth Plan\n");

      const uxuiCli = path.join(REPO_ROOT, "packages/pack-uxui/dist/cli.js");
      const initHome = spawnSync(
        process.execPath,
        [
          uxuiCli,
          "--init",
          "--page",
          "home",
          "--style",
          "editorial",
          "--dir",
          "docs/product/uxui",
          "--json",
        ],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(initHome.status, 0, initHome.stderr);
      const initDash = spawnSync(
        process.execPath,
        [uxuiCli, "--init", "--page", "dashboard", "--dir", "docs/product/uxui", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(initDash.status, 0, initDash.stderr);

      const auditDir = spawnSync(
        process.execPath,
        [uxuiCli, "--audit", "docs/product/uxui", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(auditDir.status, 0, auditDir.stderr);
      const auditJson = JSON.parse(auditDir.stdout) as { ok: boolean; auditedFiles: string[] };
      assert.equal(auditJson.ok, true);
      assert.equal(auditJson.auditedFiles.length, 2);

      const populated = buildStagePacket(
        "plan",
        dir,
        resolveYieldDecision({ stage: "plan", configMode: "auto" }),
      );
      assert.deepEqual(populated.discoveredInputs.missingInputs, []);
      assert.ok(populated.discoveredInputs.analysisDocs.includes("docs/product/prd.md"));
      assert.ok(populated.discoveredInputs.planDocs.includes("docs/product/plan-auth.md"));
      assert.equal(populated.discoveredInputs.uxSpecs.length, 2);
    });
  });

  it("supports execution-ready provider adapters, safe shell:false validation, --out-dir isolation, and --game-asset presets", async () => {
    await Promise.resolve().then(async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-mm-exec-"));
      try {
        // Provider resolution matrix.
        assert.equal(
          resolveProviderMode("video", "auto", { env: {}, hasFfmpeg: true }).mode,
          "local",
        );
        assert.equal(
          resolveProviderMode("image", "auto", { env: {}, hasFfmpeg: true }).mode,
          "host",
        );
        assert.equal(
          resolveProviderMode("image", "auto", {
            env: {
              ZEALAKIT_IMAGE_API_URL: "https://example.invalid/gen",
              ZEALAKIT_IMAGE_API_KEY: "test-key",
            },
            hasFfmpeg: false,
          }).mode,
          "api",
        );

        // Safe arg validation blocks shell metacharacters, unknown binaries, protocols, and traversal.
        assert.equal(validateSafeMediaArgs("sh", ["-c", "echo hi"], dir).ok, false);
        assert.equal(validateSafeMediaArgs("ffmpeg", ["-i", "a.mp4;rm -rf /"], dir).ok, false);
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-i", "https://evil.invalid/x.mp4", "out.mp4"], dir).ok,
          false,
        );
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-protocol_whitelist", "file,http", "out.mp4"], dir).ok,
          false,
        );
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-i", "../outside.mp4", "out.mp4"], dir).ok,
          false,
        );
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-y", "-i", "in.mp4", "media-output/out.mp4"], dir).ok,
          true,
        );

        // --out-dir rejects path traversal.
        assert.throws(() => resolveConfinedOutDir(dir, "../escape"));

        // Game-ready metadata across image, video, audio.
        const image = buildImageSpecPacket({
          title: "Dungeon Tiles",
          outDir: "scenes/dungeon",
          gameAsset: true,
          tileable: true,
          transparentBackground: true,
          spriteGrid: parseSpriteGrid("4x4x64"),
        });
        assert.equal(image.gameAsset?.tileable, true);
        assert.equal(image.gameAsset?.transparentBackground, true);
        assert.deepEqual(image.gameAsset?.spriteGrid, { cols: 4, rows: 4, cellPx: 64 });
        assert.equal(image.gameAsset?.engineFolder, "assets/art");

        const video = buildVideoPlanPacket({
          title: "Title Loop",
          outDir: "scenes/dungeon",
          gameAsset: true,
          preset: "loop",
          targetFps: 60,
        });
        assert.equal(video.gameAsset?.container, "webm");
        assert.equal(video.gameAsset?.targetFps, 60);

        const audio = buildAudioSpecPacket({
          title: "Boss Theme",
          outDir: "scenes/dungeon",
          gameAsset: true,
          loopable: true,
          bpm: 132,
          musicalKey: "Dm",
          stemCategory: "bgm",
          fadeInMs: 500,
          fadeOutMs: 1500,
        });
        assert.equal(audio.gameAsset?.loopable, true);
        assert.equal(audio.gameAsset?.bpm, 132);
        assert.equal(audio.gameAsset?.musicalKey, "Dm");
        assert.equal(audio.gameAsset?.stemCategory, "bgm");

        const outDir = path.join(dir, "scenes/dungeon");
        fs.mkdirSync(outDir, { recursive: true });

        // Approval gate pauses when --execute is set without --yes.
        const gated = await executeMediaRequest(
          {
            kind: "video",
            cwd: dir,
            outDir,
            provider: "local",
            execute: true,
            yes: false,
            specArtifactPath: "scenes/dungeon/storyboard.json",
            licensesPath: "scenes/dungeon/licenses.json",
            commandSpec: video.primaryCommandSpec,
            promptBrief: "Title Loop",
          },
          { hasFfmpeg: true },
        );
        assert.equal(gated.status, "approval-required");

        // Without populated licenses.json, QA fails closed as red.
        const executedNoLicense = await executeMediaRequest(
          {
            kind: "video",
            cwd: dir,
            outDir,
            provider: "local",
            execute: true,
            yes: true,
            specArtifactPath: "scenes/dungeon/storyboard.json",
            licensesPath: "scenes/dungeon/licenses.json",
            commandSpec: video.primaryCommandSpec,
            promptBrief: "Title Loop",
          },
          {
            hasFfmpeg: true,
            localRunner: () => ({ ok: true, exitCode: 0, stdout: "ok", stderr: "", errors: [] }),
          },
        );
        assert.equal(executedNoLicense.status, "executed");
        assert.equal(executedNoLicense.qaReport?.verdict, "red");

        // With populated licenses.json, QA reports green.
        fs.writeFileSync(
          path.join(outDir, "licenses.json"),
          JSON.stringify({
            schemaVersion: 1,
            approvalRequired: true,
            entries: [
              {
                assetPath: "scenes/dungeon/final/loop.webm",
                sourceType: "local",
                license: "custom-original",
              },
            ],
          }),
          "utf-8",
        );

        // Local mock execution succeeds and attaches QA report.
        const executed = await executeMediaRequest(
          {
            kind: "video",
            cwd: dir,
            outDir,
            provider: "local",
            execute: true,
            yes: true,
            specArtifactPath: "scenes/dungeon/storyboard.json",
            licensesPath: "scenes/dungeon/licenses.json",
            commandSpec: video.primaryCommandSpec,
            promptBrief: "Title Loop",
          },
          {
            hasFfmpeg: true,
            localRunner: () => ({ ok: true, exitCode: 0, stdout: "ok", stderr: "", errors: [] }),
          },
        );
        assert.equal(executed.status, "executed");
        assert.equal(executed.qaReport?.verdict, "green");

        // Host fallback returns structured handoff packet.
        const yielded = await executeMediaRequest(
          {
            kind: "image",
            cwd: dir,
            outDir,
            provider: "auto",
            execute: true,
            yes: true,
            specArtifactPath: "scenes/dungeon/images/image-spec.md",
            licensesPath: "scenes/dungeon/licenses.json",
            promptBrief: "Dungeon Tiles",
            hostCapabilities: ["image-generator"],
            env: {},
          },
          { hasFfmpeg: false },
        );
        assert.equal(yielded.status, "yielded-to-host");
        assert.equal(yielded.hostHandoff?.action, "yield-to-host");
        assert.equal(yielded.hostHandoff?.approvalRequired, true);

        // Mock API adapter calls configured HTTPS endpoint without leaking key.
        const apiRes = await executeMediaRequest(
          {
            kind: "image",
            cwd: dir,
            outDir,
            provider: "api",
            execute: true,
            yes: true,
            specArtifactPath: "scenes/dungeon/images/image-spec.md",
            licensesPath: "scenes/dungeon/licenses.json",
            promptBrief: "Dungeon Tiles",
            env: {
              ZEALAKIT_IMAGE_API_URL: "https://example.invalid/v1/image",
              ZEALAKIT_IMAGE_API_KEY: "super-secret",
            },
          },
          {
            fetchImpl: async () => new Response(JSON.stringify({ id: "job-1" }), { status: 200 }),
          },
        );
        assert.equal(apiRes.status, "executed");
        assert.equal(JSON.stringify(apiRes).includes("super-secret"), false);

        // CLI --out-dir isolation & --execute approval gate exit code 3.
        const mmCli = path.join(REPO_ROOT, "packages/pack-multimedia/dist/cli.js");
        const cliRes = spawnSync(
          process.execPath,
          [
            mmCli,
            "audio",
            "--game-asset",
            "--loop",
            "--bpm",
            "120",
            "--key",
            "Am",
            "--stem",
            "bgm",
            "--out-dir",
            "scenes/boss",
            "--init",
            "--provider",
            "host",
            "--json",
          ],
          { cwd: dir, encoding: "utf-8" },
        );
        assert.equal(cliRes.status, 0, cliRes.stderr);
        assert.ok(fs.existsSync(path.join(dir, "scenes/boss/audio/cue-sheet.json")));
        assert.ok(fs.existsSync(path.join(dir, "scenes/boss/licenses.json")));

        const cliEscape = spawnSync(
          process.execPath,
          [mmCli, "image", "--out-dir", "../escape", "--json"],
          { cwd: dir, encoding: "utf-8" },
        );
        assert.equal(cliEscape.status, 3);

        // Regression: unlisted ffmpeg protocols, -/option, ffprobe symlink, --title doctor, NaN QA, no side-effect before --yes.
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-i", "cache:/etc/passwd", "out.mp4"], dir).ok,
          false,
        );
        assert.equal(
          validateSafeMediaArgs("ffmpeg", ["-/vf", "/etc/passwd", "-i", "a.mp4", "out.mp4"], dir)
            .ok,
          false,
        );
        const outsideLink = path.join(dir, "etc-link");
        fs.symlinkSync("/etc", outsideLink);
        assert.equal(
          validateSafeMediaArgs("ffprobe", ["-v", "error", "etc-link/hosts"], dir).ok,
          false,
        );
        assert.equal(evaluateMediaQa({ lufs: Number.NaN }).verdict, "red");

        const titleDoctor = spawnSync(
          process.execPath,
          [mmCli, "video", "--title", "doctor", "--json"],
          { cwd: dir, encoding: "utf-8" },
        );
        assert.equal(titleDoctor.status, 0, titleDoctor.stderr);
        assert.equal((JSON.parse(titleDoctor.stdout) as { kind: string }).kind, "video");

        const noSideEffectDir = path.join(dir, "gated-out");
        const gatedCli = spawnSync(
          process.execPath,
          [mmCli, "video", "--out-dir", "gated-out", "--execute", "--provider", "local", "--json"],
          { cwd: dir, encoding: "utf-8" },
        );
        assert.equal(gatedCli.status, 3);
        assert.equal(fs.existsSync(noSideEffectDir), false);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    });
  });
});
