import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

/**
 * Shared skills are authored once in `recipes/_shared/<skill>/` and copied into
 * their targets. A hand-edited copy drifts silently, so this test fails on any
 * difference. Run `pnpm sync:skills` after editing a canonical source.
 */

const CLIENT_TEMPLATE_TARGETS = new Set([
  "templates/node/astro-react-client",
  "templates/node/vite-react",
  "templates/node/vite-svelte",
  "templates/node/vite-vue",
]);

const TEMPLATE_TARGETS = [
  "templates/go/gin-api",
  "templates/go/stdlib-api",
  "templates/go/stdlib-worker",
  "templates/node/astro-react-client",
  "templates/node/astro-react-hybrid",
  "templates/node/hono",
  "templates/node/nest",
  "templates/node/next",
  "templates/node/nuxt",
  "templates/node/vite-react",
  "templates/node/vite-svelte",
  "templates/node/vite-vue",
  "templates/python/fastapi-api",
  "templates/python/python-worker",
  "templates/python/py-analytics",
  "templates/python/py-ai-rag",
  "templates/python/py-ai-agent",
  "templates/python/py-ml-inference",
  "templates/rust/rust-file-io",
  "templates/rust/rust-cli-worker",
  "templates/rust/rust-axum-api",
  "templates/rust/rust-actix-api",
  "templates/rust/rust-wasm-core",
  "templates/rust/rust-tauri-app",
  "templates/rust/rust-gpui-app",
  "templates/rust/rust-embedded-mcu",
  "templates/rust/rust-esp-app",
  "templates/rust/rust-edge-linux",
];

const REPO_DOCS_SHARED = path.join(PACKAGE_ROOT, "recipes/_shared/repo-docs");
const REPO_DOCS_SKILL_PATH = ".agents/skills/repo-docs";
const REPO_DOCS_TARGETS = ["recipes/node/docs", "recipes/go/docs-go", "recipes/python/docs-python"];

function listFiles(dir: string, base = dir, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, out);
    else out.push(path.relative(base, full));
  }
  return out.sort();
}

function assertMatchesShared(sharedDir: string, destination: string, label: string): void {
  const expected = listFiles(sharedDir);
  const actual = listFiles(destination);
  assert.deepEqual(actual, expected, `${label}: file list differs`);
  for (const relative of expected) {
    assert.deepEqual(
      fs.readFileSync(path.join(destination, relative)),
      fs.readFileSync(path.join(sharedDir, relative)),
      `${label}/${relative} differs from ${path.relative(PACKAGE_ROOT, sharedDir)}`,
    );
  }
}

describe("repo-docs shared skill parity", () => {
  it("has a canonical source", () => {
    assert.ok(fs.existsSync(path.join(REPO_DOCS_SHARED, "SKILL.md")));
    assert.ok(fs.existsSync(path.join(REPO_DOCS_SHARED, "check-docs.mjs")));
    assert.ok(fs.existsSync(path.join(REPO_DOCS_SHARED, "profile.schema.json")));
  });

  for (const target of REPO_DOCS_TARGETS) {
    it(`${target} ships a byte-identical copy`, () => {
      assertMatchesShared(
        REPO_DOCS_SHARED,
        path.join(PACKAGE_ROOT, target, REPO_DOCS_SKILL_PATH),
        `${target}/${REPO_DOCS_SKILL_PATH}`,
      );
    });

    it(`${target} keeps .cursor -> .agents`, () => {
      const cursor = path.join(PACKAGE_ROOT, target, ".cursor");
      assert.ok(fs.lstatSync(cursor).isSymbolicLink(), `${cursor} must be a symlink`);
      assert.equal(fs.readlinkSync(cursor), ".agents");
    });
  }
});

for (const skill of ["solid", "clean-architecture"] as const) {
  const shared = path.join(PACKAGE_ROOT, "recipes/_shared", skill);
  const skillPath = `.agents/skills/${skill}`;
  const targets =
    skill === "clean-architecture"
      ? TEMPLATE_TARGETS.filter((target) => !CLIENT_TEMPLATE_TARGETS.has(target))
      : TEMPLATE_TARGETS;

  describe(`${skill} shared skill parity`, () => {
    it("has a canonical source and synced kit copy", () => {
      assert.ok(fs.existsSync(path.join(shared, "SKILL.md")));
      assertMatchesShared(shared, path.join(PACKAGE_ROOT, skillPath), skillPath);
    });

    for (const target of targets) {
      it(`${target} ships a byte-identical copy`, () => {
        assertMatchesShared(
          shared,
          path.join(PACKAGE_ROOT, target, skillPath),
          `${target}/${skillPath}`,
        );
      });
    }

    if (skill === "clean-architecture") {
      for (const clientTarget of CLIENT_TEMPLATE_TARGETS) {
        it(`${clientTarget} does not ship backend clean-architecture skill`, () => {
          assert.equal(fs.existsSync(path.join(PACKAGE_ROOT, clientTarget, skillPath)), false);
        });
      }
    }
  });
}
