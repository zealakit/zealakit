import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import {
  analyzeModularity,
  buildProjectManifest,
  checkProjectStructure,
  countSloc,
  type StructureDiagnostic,
  toLegacyProjectReport,
} from "@zealakit/core/internal";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";

registerNodeEcosystem();
registerPythonEcosystem();

const tempDirs: string[] = [];

function makeTempProject(template = "vite-react", ecosystem: "node" | "python" = "node"): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-modularity-"));
  tempDirs.push(dir);
  const manifest = buildProjectManifest({
    ecosystem,
    template,
    recipes: [],
    requestedRecipes: [],
    targetDir: dir,
  });
  fs.writeFileSync(
    path.join(dir, "zealakit.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf-8",
  );
  return dir;
}

function writeRel(root: string, rel: string, content: string): void {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf-8");
}

function codeLines(
  n: number,
  template = (i: number) => `export const v${i} = () => ${i};`,
): string {
  return Array.from({ length: n }, (_, i) => template(i)).join("\n");
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("modularity & file-size guardrails (Plan 31)", () => {
  it("enforces two-tier UI component SLOC budgets (350 info / 700 warn)", () => {
    const root = makeTempProject("vite-react");
    writeRel(root, "src/components/small.tsx", codeLines(340));
    writeRel(root, "src/components/medium.tsx", codeLines(360));
    writeRel(root, "src/components/large.tsx", codeLines(710));

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-react", diags);

    const byPath = new Map(diags.map((d) => [d.path, d]));
    assert.equal(byPath.get("src/components/small.tsx"), undefined);
    assert.equal(byPath.get("src/components/medium.tsx")?.code, "ARCH_FILE_SIZE_EXCEEDED");
    assert.equal(byPath.get("src/components/medium.tsx")?.severity, "info");
    assert.match(byPath.get("src/components/medium.tsx")?.message ?? "", /ui-component/);
    assert.equal(byPath.get("src/components/large.tsx")?.code, "ARCH_FILE_SIZE_EXCEEDED");
    assert.equal(byPath.get("src/components/large.tsx")?.severity, "warn");
    assert.match(byPath.get("src/components/large.tsx")?.message ?? "", /700/);
  });

  it("enforces two-tier service-module budgets (600 info / 1000 warn) and excludes hooks from ui-component", () => {
    const root = makeTempProject("vite-react");
    writeRel(root, "src/app/features/media/hooks/use-media.ts", codeLines(400));
    writeRel(root, "src/application/ok.ts", codeLines(590));
    writeRel(root, "src/application/soft.ts", codeLines(620));
    writeRel(root, "src/application/hard.ts", codeLines(1010));

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-react", diags);

    const byPath = new Map(diags.map((d) => [d.path, d]));
    assert.equal(byPath.get("src/app/features/media/hooks/use-media.ts"), undefined);
    assert.equal(byPath.get("src/application/ok.ts"), undefined);
    assert.equal(byPath.get("src/application/soft.ts")?.severity, "info");
    assert.match(byPath.get("src/application/soft.ts")?.message ?? "", /service-module/);
    assert.equal(byPath.get("src/application/hard.ts")?.severity, "warn");
  });

  it("strips SFC <style> blocks and comments lexically while preserving URLs", () => {
    const vue = [
      "<template><div>ok</div></template>",
      '<script setup lang="ts">',
      'const url = "https://zealakit.dev";',
      ...Array.from({ length: 400 }, (_, i) => `// comment ${i}`),
      ...Array.from({ length: 190 }, (_, i) => `const x${i} = ${i};`),
      "</script>",
      "<style scoped>",
      ...Array.from({ length: 500 }, (_, i) => `.c${i} { color: red; }`),
      "</style>",
    ].join("\n");
    assert.ok(countSloc(vue, ".vue") <= 210);

    const root = makeTempProject("vite-vue");
    writeRel(root, "src/components/styled.vue", vue);
    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-vue", diags);
    assert.equal(diags.length, 0);
  });

  it("auto-exempts catalogs, tests, declarations, stories, generated files, and pure data modules", () => {
    const root = makeTempProject("vite-react");
    writeRel(root, "src/lib/catalog/libraries.ts", codeLines(1200));
    writeRel(root, "src/components/foo/foo.types.test.tsx", codeLines(900));
    writeRel(root, "src/types/global.d.ts", codeLines(900));
    writeRel(root, "src/components/btn/btn.stories.tsx", codeLines(900));
    writeRel(root, "src/components/ui/zealakit.generated.ts", codeLines(900));
    writeRel(root, "src/lib/gen.ts", `// @generated\n${codeLines(900)}`);
    writeRel(
      root,
      "src/lib/lookup.ts",
      Array.from({ length: 900 }, (_, i) => `export const ITEM_${i} = "${i}";`).join("\n"),
    );

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-react", diags);
    assert.equal(diags.length, 0);
  });

  it("supports auditable inline waiver pragmas and rejects empty reasons", () => {
    const root = makeTempProject("vite-react");
    writeRel(
      root,
      "src/components/canvas.tsx",
      `// zealakit-ignore file-size: canvas renderer state machine\n${codeLines(900)}`,
    );
    writeRel(
      root,
      "src/components/empty-waiver.tsx",
      `// zealakit-ignore file-size:   \n${codeLines(900)}`,
    );
    writeRel(
      root,
      "src/components/map.vue",
      `<!-- zealakit-ignore file-size: svg map -->\n<template><div>\n${codeLines(800, (i) => `<p>${i}</p>`)}\n</div></template>`,
    );

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-react", diags);
    const byPath = new Map(diags.map((d) => [d.path, d]));

    assert.equal(byPath.get("src/components/canvas.tsx")?.code, "ARCH_FILE_SIZE_WAIVED");
    assert.equal(byPath.get("src/components/canvas.tsx")?.severity, "info");
    assert.match(byPath.get("src/components/canvas.tsx")?.message ?? "", /canvas renderer/);
    assert.equal(byPath.get("src/components/empty-waiver.tsx")?.code, "ARCH_FILE_SIZE_EXCEEDED");
    assert.equal(byPath.get("src/components/empty-waiver.tsx")?.severity, "warn");
    assert.equal(byPath.get("src/components/map.vue")?.code, "ARCH_FILE_SIZE_WAIVED");
    assert.equal(byPath.get("src/components/map.vue")?.severity, "info");
  });

  it("supports Python hash waiver pragmas", () => {
    const root = makeTempProject("fastapi-api", "python");
    const pyBody = Array.from({ length: 1020 }, (_, i) => `x_${i} = ${i}`).join("\n");
    writeRel(
      root,
      "src/app/table.py",
      `# zealakit-ignore file-size: static parser\ndef f():\n    pass\n${pyBody}`,
    );

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "python", "fastapi-api", diags);
    assert.equal(diags.length, 1);
    assert.equal(diags[0]?.code, "ARCH_FILE_SIZE_WAIVED");
  });

  it("skips symlinks pointing outside the project root", () => {
    const root = makeTempProject("vite-react");
    const outside = makeTempProject("vite-react");
    writeRel(outside, "huge.tsx", codeLines(1200));
    fs.mkdirSync(path.join(root, "src/components"), { recursive: true });
    fs.symlinkSync(path.join(outside, "huge.tsx"), path.join(root, "src/components/escaped.tsx"));

    const diags: StructureDiagnostic[] = [];
    analyzeModularity(root, "node", "vite-react", diags);
    assert.equal(diags.length, 0);
  });

  it("fails --strict only on warn (>hard ceiling), and keeps legacy doctor info-only status ok", () => {
    const root = makeTempProject("vite-react");
    writeRel(root, "src/components/medium.tsx", codeLines(360));
    const reportSoft = checkProjectStructure(root, { strict: true });
    const softArch = reportSoft.diagnostics.filter((d) => d.code === "ARCH_FILE_SIZE_EXCEEDED");
    assert.equal(softArch.length, 1);
    assert.equal(softArch[0]?.severity, "info");
    assert.equal(
      toLegacyProjectReport({
        ...reportSoft,
        diagnostics: softArch,
      }).checks.find((c) => c.id === "recipe-files")?.status,
      "ok",
    );

    writeRel(root, "src/components/huge.tsx", codeLines(710));
    const reportHard = checkProjectStructure(root, { strict: true });
    assert.equal(reportHard.ok, false);
    assert.ok(
      reportHard.diagnostics.some(
        (d) => d.code === "ARCH_FILE_SIZE_EXCEEDED" && d.severity === "warn",
      ),
    );
  });
});
