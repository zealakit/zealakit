import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { buildScaffoldPlan, checkProjectStructure, scaffoldProject } from "@zealakit/core/internal";

import {
  getExternalTool,
  inspectCompanionHarness,
} from "../../packages/core/src/lighthouse/index.js";
import { directoryHasFiles } from "../../packages/core/src/validation/target-dir.js";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-showcase-audit-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

let seq = 0;
function freshDir(label: string): string {
  const dir = path.join(tmpRoot, `${label}-${++seq}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function runGit(cwd: string, args: string[]): string {
  const res = spawnSync("git", args, {
    cwd,
    encoding: "utf-8",
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "Zealakit Test",
      GIT_AUTHOR_EMAIL: "test@example.com",
      GIT_COMMITTER_NAME: "Zealakit Test",
      GIT_COMMITTER_EMAIL: "test@example.com",
    },
  });
  assert.equal(res.status, 0, `git ${args.join(" ")} failed: ${res.stderr}`);
  return (res.stdout ?? "").trim();
}

describe("zealakit-web-showcase audit fixes", () => {
  it("1. hookform-zod wires zodResolver, localized schemas, noValidate, and flags missing noValidate", async () => {
    const cwd = freshDir("hookform");
    const target = await scaffoldProject(
      { projectName: "web", templateId: "vite-react", recipeIds: ["hookform-zod"] },
      cwd,
    );

    const loginTsx = fs.readFileSync(path.join(target, "src/app/features/auth/login.tsx"), "utf-8");
    const loginHook = fs.readFileSync(
      path.join(target, "src/app/features/auth/hooks/use-login-form.ts"),
      "utf-8",
    );
    const authSchema = fs.readFileSync(
      path.join(target, "src/lib/schemas/auth.schema.ts"),
      "utf-8",
    );

    assert.match(loginTsx, /<form\b[^>]*\bnoValidate\b/);
    assert.match(loginTsx, /aria-invalid=/);
    assert.match(loginHook, /zodResolver\(schema\)/);
    assert.match(loginHook, /email:\s*""/);
    assert.match(loginHook, /password:\s*""/);
    assert.match(authSchema, /message:ERROR\.INVALID_VALUE/);
    assert.match(authSchema, /message:ERROR\.MIN_LENGTH/);

    const cleanReport = checkProjectStructure(target);
    assert.equal(
      cleanReport.diagnostics.some((d) => d.rule === "form-novalidate-with-schema"),
      false,
    );

    fs.writeFileSync(
      path.join(target, "src/app/features/auth/bad-form.tsx"),
      `export const BadForm = () => <form onSubmit={() => {}}><input /></form>;\n`,
      "utf-8",
    );
    const flagged = checkProjectStructure(target);
    assert.ok(flagged.diagnostics.some((d) => d.rule === "form-novalidate-with-schema"));
  });

  it("2. astro templates split locales into common/action/field/message and check flags missing namespaces", async () => {
    for (const templateId of ["astro-react-client", "astro-react-hybrid"] as const) {
      const cwd = freshDir(`locale-${templateId}`);
      const target = await scaffoldProject({ projectName: "site", templateId, recipeIds: [] }, cwd);
      for (const lang of ["en", "vi"] as const) {
        for (const ns of ["common.json", "action.json", "field.json", "message.json"] as const) {
          assert.ok(
            fs.existsSync(path.join(target, "src/i18n/locales", lang, ns)),
            `missing ${templateId} ${lang}/${ns}`,
          );
        }
      }
      const translations = fs.readFileSync(path.join(target, "src/i18n/translations.ts"), "utf-8");
      assert.match(translations, /export function translateKey/);
      const clean = checkProjectStructure(target);
      assert.equal(
        clean.diagnostics.some((d) => d.rule === "locale-namespaces-split"),
        false,
      );
    }

    // Removing action.json triggers locale-namespaces-split warning.
    const cwd = freshDir("locale-missing");
    const target = await scaffoldProject(
      { projectName: "site", templateId: "astro-react-client", recipeIds: [] },
      cwd,
    );
    fs.rmSync(path.join(target, "src/i18n/locales/en/action.json"));
    const report = checkProjectStructure(target);
    assert.ok(report.diagnostics.some((d) => d.rule === "locale-namespaces-split"));
  });

  it("3. tailwindcss v4 emits @import tailwindcss, @theme tokens, @layer base, and flags v3 config/directives", async () => {
    const cwd = freshDir("tw4");
    const target = await scaffoldProject(
      { projectName: "web", templateId: "vite-react", recipeIds: ["tailwindcss"] },
      cwd,
    );
    const css = fs.readFileSync(path.join(target, "src/styles/globals.css"), "utf-8");
    assert.match(css, /@import "tailwindcss";/);
    assert.match(css, /@theme\s*\{/);
    assert.match(css, /--radius-sm:/);
    assert.match(css, /--radius-md:/);
    assert.match(css, /--radius-lg:/);
    assert.match(css, /--radius-xl:/);
    assert.match(css, /--radius-full:/);
    assert.match(css, /--color-focus-ring:/);
    assert.match(css, /@layer base/);
    assert.doesNotMatch(css, /@tailwind\s+base/);

    // Astro & Next wrap resets in @layer base.
    const astroCss = fs.readFileSync(
      path.join(
        await scaffoldProject(
          {
            projectName: "astro-site",
            templateId: "astro-react-client",
            recipeIds: ["tailwindcss"],
          },
          freshDir("tw4-astro"),
        ),
        "src/styles/global.css",
      ),
      "utf-8",
    );
    assert.match(astroCss, /@import "tailwindcss";/);
    assert.match(astroCss, /@layer base/);

    // Flag legacy v3 config and directives.
    fs.writeFileSync(path.join(target, "tailwind.config.js"), "export default {};\n", "utf-8");
    fs.writeFileSync(path.join(target, "src/styles/legacy.css"), "@tailwind base;\n", "utf-8");
    const report = checkProjectStructure(target);
    assert.equal(report.diagnostics.filter((d) => d.rule === "tailwind-v4-conventions").length, 2);
  });

  it("4. static check flags secrets/demo credentials in frontend state and VITE_* public env vars", async () => {
    const cwd = freshDir("creds");
    const target = await scaffoldProject(
      { projectName: "web", templateId: "vite-react", recipeIds: [] },
      cwd,
    );
    assert.equal(
      checkProjectStructure(target).diagnostics.some((d) => d.rule === "no-frontend-credentials"),
      false,
    );

    fs.writeFileSync(
      path.join(target, "src/app/features/auth/unsafe-demo.tsx"),
      `const secret = import.meta.env.VITE_API_SECRET;\nconst demoPassword = "Password123!";\nexport const x = [secret, demoPassword];\n`,
      "utf-8",
    );
    const flagged = checkProjectStructure(target);
    assert.ok(
      flagged.diagnostics.some(
        (d) => d.rule === "no-frontend-credentials" && d.severity === "error",
      ),
    );
  });

  it("5. zealakit-headless-kit emits cva+cn Button and Input with variants, sizes, and semantic focus tokens", async () => {
    const cwd = freshDir("ds");
    const target = await scaffoldProject(
      {
        projectName: "web",
        templateId: "vite-react",
        recipeIds: ["zealakit-headless-kit", "tailwindcss"],
      },
      cwd,
    );
    const button = fs.readFileSync(path.join(target, "src/components/ui/button.tsx"), "utf-8");
    const input = fs.readFileSync(path.join(target, "src/components/ui/input.tsx"), "utf-8");
    assert.match(button, /class-variance-authority/);
    assert.match(button, /buttonVariants = cva\(/);
    assert.match(button, /secondary:/);
    assert.match(button, /icon:/);
    assert.match(button, /--color-focus-ring/);
    assert.match(button, /--radius-md/);
    assert.match(input, /inputVariants = cva\(/);
    assert.match(input, /invalid:/);
    assert.match(input, /aria-invalid=/);
  });

  it("6. dompurify recipe provides sanitizeHtml wrapper, quill depends on it, and check flags unsanitized sinks", async () => {
    const cwd = freshDir("dompurify");
    const target = await scaffoldProject(
      { projectName: "web", templateId: "vite-react", recipeIds: ["dompurify"] },
      cwd,
    );
    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    assert.ok(pkg.dependencies["dompurify"]);
    assert.equal(pkg.devDependencies?.["@types/dompurify"], undefined);
    const wrapper = fs.readFileSync(
      path.join(target, "src/lib/sanitize/sanitize-html.ts"),
      "utf-8",
    );
    assert.match(wrapper, /DOMPurify\.sanitize/);
    assert.match(wrapper, /escapeHtmlFallback/);

    const quillPlan = buildScaffoldPlan(
      { projectName: "editor", templateId: "vite-react", recipeIds: ["zealakit-quill"] },
      cwd,
    );
    assert.ok(quillPlan.config.recipeIds.includes("dompurify"));

    fs.writeFileSync(
      path.join(target, "src/app/features/auth/raw-preview.tsx"),
      `export const Raw = ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: html }} />;\n`,
      "utf-8",
    );
    const flagged = checkProjectStructure(target);
    assert.ok(flagged.diagnostics.some((d) => d.rule === "unsanitized-html-sink"));

    fs.writeFileSync(
      path.join(target, "src/app/features/auth/raw-preview.tsx"),
      `import { sanitizeHtml } from "@/lib/sanitize";\nexport const Safe = ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;\n`,
      "utf-8",
    );
    const cleaned = checkProjectStructure(target);
    assert.equal(
      cleaned.diagnostics.some((d) => d.rule === "unsanitized-html-sink"),
      false,
    );
  });

  it("7. ponytail replaces caveman with DietrichGebert/ponytail opt-in guidance", () => {
    assert.equal(getExternalTool("caveman"), undefined);
    const ponytail = getExternalTool("ponytail");
    assert.ok(ponytail);
    assert.equal(ponytail.repoUrl, "https://github.com/DietrichGebert/ponytail");
    assert.match(ponytail.setupGuide.steps.join(" "), /DietrichGebert\/ponytail/);
    assert.match(ponytail.setupGuide.steps.join(" "), /offline/i);
    assert.match(ponytail.setupGuide.steps.join(" "), /zealakit check/);
    assert.match(ponytail.setupGuide.steps.join(" "), /zealakit doctor/);

    const dir = freshDir("ponytail-detect");
    const fakeHome = freshDir("ponytail-home");
    fs.mkdirSync(path.join(fakeHome, ".claude/plugins/ponytail"), { recursive: true });
    const found = inspectCompanionHarness(dir, fakeHome);
    assert.ok(found.some((p) => p.id === "ponytail" && p.kind === "tool"));
  });

  it("8. scaffolding preserves pre-initialized .git directories and history across Node/Go/Python/Rust", async () => {
    const cases: Array<{ templateId: string; markerFile: string }> = [
      { templateId: "vite-react", markerFile: "package.json" },
      { templateId: "stdlib-api", markerFile: "go.mod" },
      { templateId: "fastapi-api", markerFile: "pyproject.toml" },
      { templateId: "rust-cli-worker", markerFile: "Cargo.toml" },
    ];

    for (const entry of cases) {
      const cwd = freshDir(`git-${entry.templateId}`);
      const repoDir = path.join(cwd, "my-app");
      fs.mkdirSync(repoDir, { recursive: true });
      runGit(repoDir, ["init", "-b", "main"]);
      assert.equal(
        directoryHasFiles(repoDir),
        false,
        `empty .git-only repo should count as empty for ${entry.templateId}`,
      );

      // Dry-run plan reports preservation warning.
      const plan = buildScaffoldPlan(
        { projectName: "my-app", templateId: entry.templateId, recipeIds: [] },
        cwd,
      );
      assert.ok(
        plan.warnings.some((w) => w.includes(".git") && /preserved/i.test(w)),
        `expected .git preservation warning for ${entry.templateId}`,
      );

      // Also add a real commit so history/SHA/branch preservation is verified!
      fs.writeFileSync(path.join(repoDir, "README.initial.md"), "# initial\n", "utf-8");
      runGit(repoDir, ["add", "README.initial.md"]);
      runGit(repoDir, ["commit", "-m", "initial commit"]);
      const originalSha = runGit(repoDir, ["rev-parse", "HEAD"]);
      const originalBranch = runGit(repoDir, ["rev-parse", "--abbrev-ref", "HEAD"]);

      await scaffoldProject(
        { projectName: "my-app", templateId: entry.templateId, recipeIds: [] },
        cwd,
      );

      assert.ok(fs.existsSync(path.join(repoDir, ".git")), `.git missing for ${entry.templateId}`);
      assert.ok(
        fs.existsSync(path.join(repoDir, entry.markerFile)),
        `${entry.markerFile} missing for ${entry.templateId}`,
      );
      assert.equal(runGit(repoDir, ["rev-parse", "HEAD"]), originalSha);
      assert.equal(runGit(repoDir, ["rev-parse", "--abbrev-ref", "HEAD"]), originalBranch);
    }
  });
});
