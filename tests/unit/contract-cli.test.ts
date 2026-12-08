import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

import { noColorEnv } from "../helpers/env.js";

/**
 * Stability contract: CLI commands and flags. `--help` output is snapshotted in
 * tests/fixtures/help/. A diff means a command or flag changed — if intended,
 * regenerate with UPDATE_SNAPSHOTS=1 and add a CHANGELOG "Breaking" note when a
 * flag or command was removed or renamed (docs/stability.md).
 */

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "apps/cli/src/index.ts");
const FIXTURES = path.join(PACKAGE_ROOT, "tests/fixtures/help");
const CONTRACT_HOME = path.join(os.tmpdir(), "zealakit-contract-home");
const CONTRACT_CONFIG_HOME = path.join(CONTRACT_HOME, ".config");
const CONTRACT_USER_CONFIG_FILE = path.join(CONTRACT_CONFIG_HOME, "zealakit", "config.json");

const COMMANDS: Array<[string, string[]]> = [
  ["root", []],
  ["create", ["create"]],
  ["check", ["check"]],
  ["add", ["add"]],
  ["info", ["info"]],
  ["doctor", ["doctor"]],
  ["outdated", ["outdated"]],
  ["mcp", ["mcp"]],
  ["recipe", ["recipe"]],
  ["recipe-init", ["recipe", "init"]],
  ["preset", ["preset"]],
  ["preset-save", ["preset", "save"]],
  ["skill", ["skill"]],
  ["skill-install", ["skill", "install"]],
];

function help(args: string[]): string {
  const result = spawnSync(
    process.execPath,
    ["--import", TSX_LOADER, CLI_ENTRY, ...args, "--help"],
    {
      encoding: "utf-8",
      env: {
        ...noColorEnv({ HOME: CONTRACT_HOME, XDG_CONFIG_HOME: CONTRACT_CONFIG_HOME }),
        COLUMNS: "100",
      },
      timeout: 60_000,
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split(CONTRACT_USER_CONFIG_FILE).join("~/.config/zealakit/config.json");
}

describe("CLI help snapshots", () => {
  for (const [name, args] of COMMANDS) {
    it(`zealakit ${args.join(" ") || "(root)"} --help`, () => {
      const actual = help(args);
      const file = path.join(FIXTURES, `${name}.txt`);
      if (process.env.UPDATE_SNAPSHOTS === "1") {
        fs.mkdirSync(FIXTURES, { recursive: true });
        fs.writeFileSync(file, actual);
      }
      assert.ok(fs.existsSync(file), `missing snapshot ${file}; run with UPDATE_SNAPSHOTS=1`);
      assert.equal(actual, fs.readFileSync(file, "utf-8"));
    });
  }
});
