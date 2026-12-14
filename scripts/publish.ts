/**
 * Manual npm release for the version in package.json.
 * Delegates to the unified `scripts/npm-publish.ts` pipeline so every release
 * runs the full test suite, tarball inspection, and provenance checks.
 *
 *   pnpm release                 # checks + tests + publish (asks for confirmation)
 *   pnpm release --dry-run       # everything except the actual upload
 *   pnpm release --skip-tests    # skip check/typecheck/test/test:pack
 *   pnpm release --tag next      # override dist-tag (default: prerelease id or "latest")
 *   pnpm release --otp 123456    # npm 2FA code
 *   pnpm release --yes           # no confirmation prompt
 *   pnpm release --allow-dirty   # allow uncommitted changes
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mappedArgs = process.argv
  .slice(2)
  .map((arg) => (arg === "--skip-tests" ? "--skip-checks" : arg));

const result = spawnSync(
  process.execPath,
  ["--import", "tsx", path.join(PROJECT_ROOT, "scripts/npm-publish.ts"), "cli", ...mappedArgs],
  { cwd: PROJECT_ROOT, stdio: "inherit" },
);

process.exit(result.status ?? 1);
