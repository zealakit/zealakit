import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  analyzeUxDocument,
  buildStarterUxSpec,
  computeContrastRatio,
  lintUxSlopRules,
} from "../../packages/pack-uxui/src/index.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const UXUI_CLI = path.join(REPO_ROOT, "packages/pack-uxui/dist/cli.js");

describe("Plan 08b Workstream D: @zealakit/zlk-pack-uxui tokens, WCAG & multi-target anti-slop rules", () => {
  it("computes accurate WCAG 2.x contrast ratios including alpha-composited #RRGGBBAA foregrounds", () => {
    const low = computeContrastRatio("#777777", "#ffffff");
    const high = computeContrastRatio("#111111", "#ffffff");
    const alphaLow = computeContrastRatio("#00000040", "#ffffff");
    assert.ok(low !== null && low < 4.5);
    assert.ok(high !== null && high > 15);
    assert.ok(alphaLow !== null && alphaLow < 2.0);
  });

  it("flags P0 heading skip, P1 contrast/reduced-motion/nested cards, and P2 copy/font/gradient", () => {
    const md = [
      "---",
      "schemaVersion: 1",
      "docType: ux-system",
      "id: UX-SYS-01",
      "title: Demo System",
      "status: active",
      "surfaceMode: operate",
      "target: web",
      "---",
      "",
      "# Title",
      "### Skipped H2",
      "",
      "```json design-tokens",
      JSON.stringify({
        colors: {
          pairs: [{ fg: "#999999", bg: "#ffffff", usage: "body" }],
        },
        typography: { body: "Inter" },
        motion: { duration: { fast: "120ms" } },
      }),
      "```",
      "",
      "Elevate your workflow with #7c3aed to #2563eb gradients.",
      "<Card><Card>nested</Card></Card>",
    ].join("\n");

    const findings = lintUxSlopRules({
      relativePath: "docs/product/ux-system.md",
      content: md,
      docType: "ux-system",
      status: "active",
      target: "web",
    });
    const codes = new Set(findings.map((f) => f.code));
    assert.ok(codes.has("UX_A11Y_HEADING_SKIP"));
    assert.ok(codes.has("UX_A11Y_CONTRAST_TOKEN"));
    assert.ok(codes.has("UX_A11Y_REDUCED_MOTION"));
    assert.ok(codes.has("UX_SLOP_NESTED_CARDS"));
    assert.ok(codes.has("UX_SLOP_GENERIC_FONT"));
    assert.ok(codes.has("UX_SLOP_CLICHE_GRADIENT"));
    assert.ok(codes.has("UX_SLOP_PLACEHOLDER_COPY"));

    const analyzed = analyzeUxDocument({ relativePath: "docs/product/ux-system.md", content: md });
    assert.equal(analyzed.target, "web");
    assert.ok(analyzed.slopFindings.some((f) => f.priority === "P0"));
  });

  it("enforces app safe-area/offline and game input/HUD/motion-split rules", () => {
    const appMd = [
      "---",
      "schemaVersion: 1",
      "docType: ux-spec",
      "id: UX-APP-01",
      "title: Checkout",
      "status: active",
      "surfaceMode: operate",
      "target: app",
      "---",
      "",
      "## Overview & Surface Context",
      "Mobile checkout.",
      "## Design Tokens",
      "Tokens.",
      "## Component & Slot Map",
      "Buttons.",
      "## State Matrix",
      "default, loading, empty, error, validation, permission-denied, overflow, responsive.",
      "## Accessibility & Keyboard",
      "Labels ready.",
      "## Microcopy & Flows",
      "Pay now.",
    ].join("\n");
    const appCodes = new Set(
      analyzeUxDocument({ relativePath: "app.md", content: appMd }).slopFindings.map((f) => f.code),
    );
    assert.ok(appCodes.has("UX_APP_SAFE_AREA_MISSING"));
    assert.ok(appCodes.has("UX_APP_OFFLINE_STATE_MISSING"));

    const gameMd = [
      "---",
      "schemaVersion: 1",
      "docType: ux-spec",
      "id: UX-GAME-01",
      "title: Combat HUD",
      "status: active",
      "surfaceMode: operate",
      "target: game",
      "---",
      "",
      "## Overview & Surface Context",
      "Combat screen.",
      "## Design Tokens",
      "```design-tokens",
      JSON.stringify({ target: "game", motion: { duration: { fast: "100ms" } } }),
      "```",
      "## Component & Slot Map",
      "Bars.",
      "## State Matrix",
      "default, loading, empty, error, validation, permission-denied, overflow, responsive.",
      "## Accessibility & Keyboard",
      "Subtitles ready.",
      "## Microcopy & Flows",
      "Attack.",
    ].join("\n");
    const gameRes = analyzeUxDocument({ relativePath: "game.md", content: gameMd });
    const gameCodes = new Set(gameRes.slopFindings.map((f) => f.code));
    assert.equal(gameRes.target, "game");
    assert.ok(gameCodes.has("UX_GAME_INPUT_MODALITY_MISSING"));
    assert.ok(gameCodes.has("UX_GAME_HUD_SAFE_AREA_MISSING"));
    assert.ok(gameCodes.has("UX_GAME_MOTION_CONFLATED"));
    assert.ok(
      gameRes.diagnostics.some(
        (d) => d.code === "DOC_SECTION_MISSING" && d.message.includes("input & navigation"),
      ),
    );
  });

  it("generates and audits multi-target multi-file directories via CLI with exit code 3 on strict P1/P0", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-uxui-targets-"));
    try {
      for (const [target, page, style] of [
        ["web", "landing", "editorial"],
        ["app", "mobile-checkout", "clean"],
        ["game", "hud", "dark-fantasy"],
      ] as const) {
        const res = spawnSync(
          process.execPath,
          [
            UXUI_CLI,
            "--target",
            target,
            "--page",
            page,
            "--style",
            style,
            "--dir",
            "docs/product/uxui",
            "--init",
            "--json",
          ],
          { cwd: dir, encoding: "utf-8" },
        );
        assert.equal(res.status, 0, res.stderr);
        const out = JSON.parse(res.stdout) as {
          ok: boolean;
          target: string;
          targetArtifact: string;
        };
        assert.equal(out.ok, true);
        assert.equal(out.target, target);
        assert.equal(out.targetArtifact, `docs/product/uxui/uxui-spec-${page}-${style}.md`);
      }

      // Fresh starter specs (draft) pass strict audit with zero P0/P1.
      const auditOk = spawnSync(
        process.execPath,
        [UXUI_CLI, "--audit", "docs/product/uxui", "--strict", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(auditOk.status, 0, auditOk.stdout);
      const parsedOk = JSON.parse(auditOk.stdout) as { ok: boolean; auditedFiles: string[] };
      assert.equal(parsedOk.ok, true);
      assert.equal(parsedOk.auditedFiles.length, 3);

      // Promote game HUD to active with a P1 missing motion split -> --strict exits 3.
      const badGamePath = path.join(dir, "docs/product/uxui/bad-game.md");
      fs.writeFileSync(
        badGamePath,
        buildStarterUxSpec({ target: "game" })
          .replace("status: draft", "status: active")
          .replace('"uiMotion":', '"motion":')
          .replace('"worldFeedback":', '"unusedWorld":'),
      );
      const strictFail = spawnSync(
        process.execPath,
        [UXUI_CLI, "--audit", badGamePath, "--strict", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(strictFail.status, 3);

      // Invalid --target exits 2.
      const badTarget = spawnSync(process.execPath, [UXUI_CLI, "--target", "vr", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(badTarget.status, 2);

      // Missing --target value exits 2; --target=game works.
      const missingTarget = spawnSync(process.execPath, [UXUI_CLI, "--target", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(missingTarget.status, 2);
      const eqTarget = spawnSync(process.execPath, [UXUI_CLI, "--target=game", "--json"], {
        cwd: dir,
        encoding: "utf-8",
      });
      assert.equal(eqTarget.status, 0);
      assert.equal((JSON.parse(eqTarget.stdout) as { target: string }).target, "game");

      // Path traversal via --init --dir exits 2.
      const escapeDir = spawnSync(
        process.execPath,
        [UXUI_CLI, "--init", "--dir", "../../tmp/ux-escape", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(escapeDir.status, 2);

      // Broken frontmatter fails --audit even without slop findings.
      const brokenMd = path.join(dir, "broken.md");
      fs.writeFileSync(brokenMd, "# No frontmatter\n");
      const brokenAudit = spawnSync(
        process.execPath,
        [UXUI_CLI, "--audit", brokenMd, "--strict", "--json"],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(brokenAudit.status, 3);

      // Special --title with brackets and --page colon quotes valid YAML and passes strict audit.
      const quoted = spawnSync(
        process.execPath,
        [
          UXUI_CLI,
          "--init",
          "--page",
          "login",
          "--title",
          "[Draft] Sign In: v2",
          "--dir",
          "docs/product/quoted",
          "--audit",
          "--strict",
          "--json",
        ],
        { cwd: dir, encoding: "utf-8" },
      );
      assert.equal(quoted.status, 0, quoted.stdout);

      // Transparent background #00000000 is composited conservatively (never fake 21:1).
      const transBg = computeContrastRatio("#FFFFFF", "#00000000");
      assert.ok(transBg !== null && transBg < 2.0);

      // Self-closing sibling cards do not leak cardDepth; touch targets catch 40px and 24x24px.
      const flatCards = lintUxSlopRules({
        relativePath: "cards.md",
        content: '<Card title="A" />\n<Card title="B" />\n',
        docType: "ux-spec",
        status: "active",
        target: "web",
      });
      assert.equal(
        flatCards.some((f) => f.code === "UX_SLOP_NESTED_CARDS"),
        false,
      );
      const smallBtn = lintUxSlopRules({
        relativePath: "btn.md",
        content: "- button margin 0px\n- Icon button 24x24px\n",
        docType: "ux-spec",
        status: "active",
        target: "app",
      });
      assert.ok(smallBtn.some((f) => f.code === "UX_A11Y_TOUCH_TARGET"));

      // Game uiMotion missing reducedMotion triggers UX_A11Y_REDUCED_MOTION.
      const gameMotion = lintUxSlopRules({
        relativePath: "gm.md",
        content:
          '```design-tokens\n{"target":"game","uiMotion":{"duration":{"fast":"100ms"},"reducedMotion":"optional"}}\n```',
        docType: "ux-spec",
        status: "active",
        target: "game",
      });
      assert.ok(gameMotion.some((f) => f.code === "UX_A11Y_REDUCED_MOTION"));

      // Explicit target override beats frontmatter target.
      const overrideRes = analyzeUxDocument({
        relativePath: "override.md",
        content: buildStarterUxSpec({ target: "web" }).replace("status: draft", "status: active"),
        target: "game",
      });
      assert.equal(overrideRes.target, "game");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
