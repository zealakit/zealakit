import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { createZealakit, nodeEcosystem } from "../../internal/api/src/index.js";
import { UI_UNSAFE_SINKS, UI_UNSAFE_URL_SCHEMES } from "../helpers/security-payloads.js";

function collectSourceFiles(
  root: string,
  exts = new Set([".ts", ".tsx", ".js", ".jsx", ".vue", ".svelte", ".css"]),
): string[] {
  const out: string[] = [];
  if (!fs.existsSync(root)) return out;
  const visit = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".agents" || entry.name === ".git")
        continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (exts.has(path.extname(entry.name))) out.push(full);
    }
  };
  visit(root);
  return out;
}

function assertNoUnsafeSinksOrUrls(root: string, label: string): void {
  const files = collectSourceFiles(root);
  assert.ok(files.length > 0, `Expected scaffolded source files for ${label}`);
  for (const file of files) {
    const content = fs.readFileSync(file, "utf-8");
    const rel = path.relative(root, file);
    for (const sink of UI_UNSAFE_SINKS) {
      assert.equal(sink.test(content), false, `${label}: unsafe sink ${sink} in ${rel}`);
    }
    for (const scheme of UI_UNSAFE_URL_SCHEMES) {
      assert.equal(scheme.test(content), false, `${label}: unsafe URL scheme ${scheme} in ${rel}`);
    }
  }
}

describe("Plan 35: security surface — ui", () => {
  it("keeps zealakit-quill-viewer free of unsafe HTML sinks, unsafe URL schemes, and heavy runtime deps", async () => {
    const zk = createZealakit({ ecosystems: [nodeEcosystem] });
    for (const template of ["vite-react", "next", "vite-vue", "vite-svelte"]) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `zk-sec-qv-${template}-`));
      try {
        await zk.scaffold.create(
          {
            templateId: template,
            projectName: `qv-${template}`,
            recipeIds: ["zealakit-quill-viewer"],
          },
          { cwd: tmp, inPlace: true },
        );
        assertNoUnsafeSinksOrUrls(tmp, `quill-viewer:${template}`);
        const pkg = JSON.parse(fs.readFileSync(path.join(tmp, "package.json"), "utf-8")) as {
          dependencies?: Record<string, string>;
        };
        const deps = Object.keys(pkg.dependencies ?? {});
        assert.equal(
          deps.includes("@zealakit/quill"),
          false,
          `${template} should not pull @zealakit/quill`,
        );
        assert.equal(
          deps.includes("@zealakit/ui-engine"),
          false,
          `${template} should not pull @zealakit/ui-engine`,
        );
        assert.equal(deps.includes("dompurify"), false, `${template} should not pull dompurify`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
  });

  it("keeps zealakit-ui-base + overlay + notice free of unsafe sinks/URLs across React/Vue/Svelte and preserves Nuxt auto-import", async () => {
    const zk = createZealakit({ ecosystems: [nodeEcosystem] });
    const matrix = [
      { template: "vite-react", expectBarrel: true },
      { template: "vite-vue", expectBarrel: true },
      { template: "vite-svelte", expectBarrel: true },
      { template: "nuxt", expectBarrel: false },
    ] as const;

    for (const row of matrix) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `zk-sec-ui-${row.template}-`));
      try {
        await zk.scaffold.create(
          {
            templateId: row.template,
            projectName: `ui-${row.template}`,
            recipeIds: ["zealakit-ui-base", "zealakit-overlay", "zealakit-notice"],
          },
          { cwd: tmp, inPlace: true },
        );
        assertNoUnsafeSinksOrUrls(tmp, `ui-base:${row.template}`);

        const uiFiles = collectSourceFiles(tmp).filter((f) =>
          f.includes(`${path.sep}ui${path.sep}`),
        );
        const joined = uiFiles.map((f) => fs.readFileSync(f, "utf-8")).join("\n");
        assert.ok(
          /overlay|dialog|sheet/i.test(joined),
          `${row.template}: missing overlay/dialog/sheet wrapper`,
        );
        assert.ok(/toast|notice/i.test(joined), `${row.template}: missing notice/toast wrapper`);

        const barrelPath = path.join(
          tmp,
          row.template === "nuxt"
            ? "components/ui/zealakit.generated.ts"
            : "src/components/ui/zealakit.generated.ts",
        );
        if (row.expectBarrel) {
          assert.ok(fs.existsSync(barrelPath), `Expected barrel at ${barrelPath}`);
          const barrelContent = fs.readFileSync(barrelPath, "utf-8");
          assert.equal(
            /export\s+\*\s+from\s+["']\.\/zealakit\.generated["']/.test(barrelContent),
            false,
          );
        } else {
          assert.equal(
            fs.existsSync(barrelPath),
            false,
            "Nuxt must omit zealakit.generated.ts barrel",
          );
        }
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
  });
});
