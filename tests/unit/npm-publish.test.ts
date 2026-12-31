import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assertPackedNoWorkspaceDeps,
  buildPublishCommandArgs,
  defaultDistTag,
  formatHelp,
  parsePublishArgs,
  partitionAlreadyPublished,
  PUBLISH_TARGETS,
  resolvePublishTargets,
  validateManifestForPublish,
} from "../../scripts/npm-publish.js";

describe("npm:publish:* script helpers", () => {
  it("infers dist-tags from semver strings", () => {
    assert.equal(defaultDistTag("1.0.0"), "latest");
    assert.equal(defaultDistTag("1.0.0-beta.6"), "beta");
    assert.equal(defaultDistTag("1.0.0-alpha.1"), "alpha");
    assert.equal(defaultDistTag("1.0.0-rc.2"), "rc");
    assert.equal(defaultDistTag("1.0.0-canary.0"), "next");
    assert.equal(defaultDistTag("1.0.0+2026-12-24"), "latest");
  });

  it("parses CLI flags and NPM_PUBLISH_* env overrides without hardcoded destinations", () => {
    const fromEnv = parsePublishArgs(["all"], {
      NPM_PUBLISH_TAG: "canary",
      NPM_PUBLISH_REGISTRY: "https://npm.pkg.github.com/",
      NPM_PUBLISH_ACCESS: "restricted",
      NPM_PUBLISH_ALLOW_DIRTY: "1",
      CI: "true",
    });
    assert.equal(fromEnv.command, "all");
    assert.equal(fromEnv.tag, "canary");
    assert.equal(fromEnv.registry, "https://npm.pkg.github.com");
    assert.equal(fromEnv.access, "restricted");
    assert.equal(fromEnv.allowDirty, true);
    assert.equal(fromEnv.provenance, true);

    const fromCli = parsePublishArgs(
      [
        "cli",
        "--tag",
        "next",
        "--registry",
        "https://registry.example.com/",
        "--access",
        "public",
        "--target-dir",
        "internal/core",
        "--dry-run",
        "--no-provenance",
        "--otp",
        "123456",
        "-y",
      ],
      {},
    );
    assert.equal(fromCli.command, "cli");
    assert.equal(fromCli.tag, "next");
    assert.equal(fromCli.registry, "https://registry.example.com");
    assert.equal(fromCli.access, "public");
    assert.equal(fromCli.targetDir, "internal/core");
    assert.equal(fromCli.dryRun, true);
    assert.equal(fromCli.provenance, false);
    assert.equal(fromCli.otp, "123456");
    assert.equal(fromCli.yes, true);

    const targets = resolvePublishTargets(fromCli);
    assert.equal(targets.length, 1);
    assert.equal(targets[0]?.dir, "internal/core");
  });

  it("skips package versions that are already on the registry", () => {
    const queue = [
      { name: "@zealakit/zlk-sdk", version: "1.0.0-beta.13" },
      { name: "@zealakit/zlk-pack-uxui", version: "1.0.0-beta.13" },
      { name: "zealakit", version: "1.0.0-beta.13" },
    ];
    const used = new Map<string, ReadonlySet<string>>([
      ["@zealakit/zlk-sdk", new Set(["1.0.0-beta.13"])],
      ["zealakit", new Set(["1.0.0-beta.12"])],
    ]);
    const { pending, skipped } = partitionAlreadyPublished(queue, used);
    assert.deepEqual(
      skipped.map((item) => item.name),
      ["@zealakit/zlk-sdk"],
    );
    assert.deepEqual(
      pending.map((item) => item.name),
      ["@zealakit/zlk-pack-uxui", "zealakit"],
    );
  });

  it("builds pnpm publish args cleanly with optional overrides", () => {
    assert.deepEqual(
      buildPublishCommandArgs({
        tag: "beta",
        access: "public",
        dryRun: true,
        allowDirty: true,
        provenance: false,
        registry: "https://registry.example.com",
        otp: "654321",
      }),
      [
        "publish",
        "--access",
        "public",
        "--tag",
        "beta",
        "--no-provenance",
        "--registry",
        "https://registry.example.com",
        "--dry-run",
        "--no-git-checks",
        "--otp",
        "654321",
      ],
    );
  });

  it("validates manifests and rejects private packages or workspace:* runtime deps", () => {
    assert.deepEqual(
      validateManifestForPublish(
        {
          name: "zealakit",
          version: "1.0.0-beta.6",
          files: ["dist"],
          license: "Apache-2.0 AND MIT",
        },
        "package.json",
      ),
      { name: "zealakit", version: "1.0.0-beta.6" },
    );
    assert.throws(
      () =>
        validateManifestForPublish(
          { name: "zealakit", version: "1.0.0", files: ["dist"], license: "MIT" },
          "package.json",
        ),
      /Apache-2\.0 AND MIT/,
    );
    assert.throws(
      () =>
        validateManifestForPublish(
          { name: "priv", version: "1.0.0", private: true, files: ["dist"] },
          "package.json",
        ),
      /private/,
    );
    assert.deepEqual(
      validateManifestForPublish(
        {
          name: "@zealakit/zlk-pack-uxui",
          version: "1.0.0-beta.13",
          files: ["dist"],
          license: "Apache-2.0",
          dependencies: { "@zealakit/zlk-sdk": "workspace:^" },
        },
        "packages/pack-uxui/package.json",
      ),
      { name: "@zealakit/zlk-pack-uxui", version: "1.0.0-beta.13" },
    );
    assert.throws(
      () =>
        validateManifestForPublish(
          {
            name: "bad-dep",
            version: "1.0.0",
            files: ["dist"],
            license: "Apache-2.0",
            dependencies: { "@zealakit/core": "workspace:*" },
          },
          "package.json",
        ),
      /workspace:\*/,
    );
    assert.ok(PUBLISH_TARGETS.some((t) => t.id === "cli"));
    assert.match(formatHelp(), /pnpm npm:publish:check/);

    const cliTarget = PUBLISH_TARGETS.find((t) => t.id === "cli")!;
    const isForbidden = (entry: string) =>
      cliTarget.forbiddenTarballPatterns.some((pattern) => pattern.test(entry));
    assert.equal(isForbidden("package/templates/go/gin-api/.env.example"), false);
    assert.equal(isForbidden("package/templates/go/gin-api/_env"), false);
    assert.equal(isForbidden("package/.env"), true);
    assert.equal(isForbidden("package/templates/go/gin-api/.env"), true);
    assert.equal(isForbidden("package/templates/go/gin-api/.env.local"), true);

    assert.throws(
      () =>
        validateManifestForPublish(
          {
            name: "bad-opt-dep",
            version: "1.0.0",
            files: ["dist"],
            license: "Apache-2.0",
            optionalDependencies: { "@zealakit/core": "workspace:*" },
          },
          "package.json",
        ),
      /optionalDependencies/,
    );
    assert.throws(
      () =>
        assertPackedNoWorkspaceDeps(
          {
            name: "packed-bad-opt",
            version: "1.0.0",
            optionalDependencies: { "@zealakit/zlk-pack-coding": "workspace:^" },
          },
          "zealakit",
        ),
      /optionalDependencies/,
    );
    assert.throws(
      () =>
        assertPackedNoWorkspaceDeps(
          {
            name: "packed-bad-dep",
            version: "1.0.0",
            dependencies: { "@zealakit/zlk-sdk": "workspace:^" },
          },
          "zealakit",
        ),
      /dependencies/,
    );
  });
});
