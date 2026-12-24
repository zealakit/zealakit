import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Diff-based monorepo test-generation CI gate.
 *
 * Compares changed production files (`packages/*`, `apps/*`, `schema/*.json`,
 * `recipes/<code>/scaffold/...`, `skills/...`) against test changes
 * (`tests/unit/*.test.ts`, `tests/scaffold/*.test.ts`, `tests/helpers/*.ts`).
 *
 * Genuine exemptions require a structured commit or PR trailer:
 *   Security-Test-Waiver: <scope-and-reason>
 */

const WAIVER_RE = /^Security-Test-Waiver:\s*(.{12,200})$/m;
const PLACEHOLDER_WAIVER_RE = /^(?:none|n\/a|skip|todo|tbd|na|-)+$/i;

export type TestGateEvaluation = {
  ok: boolean;
  waived: boolean;
  waiverReason?: string;
  requiredFiles: string[];
  testFiles: string[];
  reason: string;
};

export function requiresTestCoverage(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/");
  if (normalized.startsWith("plans/")) return false;
  if (normalized.startsWith("plans-02/")) return false;
  if (normalized.startsWith("docs/")) return false;
  if (/^README[^/]*\.md$/i.test(normalized)) return false;
  if (normalized === "CHANGELOG.md") return false;
  if (normalized.startsWith(".github/")) return false;
  if (
    normalized === "pnpm-lock.yaml" ||
    normalized === "package.json" ||
    /^\.ox(lint|fmt)rc\.json$/.test(normalized)
  ) {
    return false;
  }

  if (/^packages\/[^/]+\/src\/.+\.ts$/.test(normalized)) return true;
  if (/^packages\/pack-coding\/ecosystems\/[^/]+\/src\/.+\.ts$/.test(normalized)) return true;
  if (/^internal\/[^/]+\/src\/.+\.ts$/.test(normalized)) return true;
  if (/^apps\/[^/]+\/src\/.+\.ts$/.test(normalized)) return true;
  if (normalized.startsWith("internal/discipline-product/skills/")) return true;
  if (/^recipes\/.+\/scaffold\//.test(normalized)) return true;
  if (normalized.startsWith("skills/")) return true;
  if (/^schema\/.+\.json$/.test(normalized)) return true;
  return false;
}

export function isTestFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/");
  return (
    /^tests\/unit\/[^/]+\.test\.ts$/.test(normalized) ||
    /^tests\/scaffold\/[^/]+\.test\.ts$/.test(normalized) ||
    /^tests\/helpers\/[^/]+\.ts$/.test(normalized)
  );
}

export function extractTestWaiver(text: string): string | undefined {
  const match = WAIVER_RE.exec(text);
  const candidate = match?.[1]?.trim();
  if (!candidate) return undefined;
  if (PLACEHOLDER_WAIVER_RE.test(candidate)) return undefined;
  return candidate;
}

export function evaluateTestGate(
  changedFiles: readonly string[],
  commitMessages = "",
  prBody = "",
): TestGateEvaluation {
  const requiredFiles = changedFiles.filter(requiresTestCoverage);
  const testFiles = changedFiles.filter(isTestFile);

  if (requiredFiles.length === 0) {
    return {
      ok: true,
      waived: false,
      requiredFiles,
      testFiles,
      reason: "No production files requiring test coverage changed.",
    };
  }

  if (testFiles.length > 0) {
    return {
      ok: true,
      waived: false,
      requiredFiles,
      testFiles,
      reason: `Covered by ${testFiles.length} test file(s).`,
    };
  }

  const waiverReason = extractTestWaiver(commitMessages) ?? extractTestWaiver(prBody);
  if (waiverReason) {
    return {
      ok: true,
      waived: true,
      waiverReason,
      requiredFiles,
      testFiles,
      reason: `WAIVED (Security-Test-Waiver): ${waiverReason}`,
    };
  }

  return {
    ok: false,
    waived: false,
    requiredFiles,
    testFiles,
    reason:
      "Production files changed without corresponding test updates in tests/{unit,scaffold}/*.test.ts or a valid `Security-Test-Waiver: <scope-and-reason>` trailer (>= 12 chars).",
  };
}

function resolveOption(args: readonly string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  return idx >= 0 ? args[idx + 1] : undefined;
}

function refExists(ref: string, cwd: string): boolean {
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", ref], { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const cwd = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const head = resolveOption(args, "--head") ?? "HEAD";
  const explicitBase = resolveOption(args, "--base");
  const envBase = process.env.GITHUB_BASE_REF;

  let base: string | undefined;
  if (explicitBase && refExists(explicitBase, cwd)) {
    base = explicitBase;
  } else if (envBase && refExists(`origin/${envBase}`, cwd)) {
    base = `origin/${envBase}`;
  } else if (refExists("HEAD~1", cwd)) {
    base = "HEAD~1";
  }

  if (!base) {
    console.log("test-gate: no-base-ref (shallow checkout); skipping diff check.");
    return;
  }

  const diffOutput = execFileSync("git", ["diff", "--name-only", `${base}..${head}`], {
    cwd,
    encoding: "utf-8",
  });
  const changedFiles = diffOutput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const commitMessages = execFileSync("git", ["log", "--format=%B", `${base}..${head}`], {
    cwd,
    encoding: "utf-8",
  });
  const prBody = process.env.PR_BODY ?? "";

  const result = evaluateTestGate(changedFiles, commitMessages, prBody);
  if (result.ok) {
    console.log(`test-gate: PASS — ${result.reason}`);
    return;
  }

  console.error(`test-gate: FAIL — ${result.reason}`);
  for (const file of result.requiredFiles) {
    console.error(`  - ${file}`);
  }
  process.exit(1);
}

const isEntrypoint =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  main();
}
