import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { after, describe, it } from "node:test";

import {
  compareSemVer,
  computeRegistryInfoForDeclaration,
  executeBulkUpdates,
  findBucket,
  findRecipeBlockRange,
  isAllowedMutationRequest,
  isValidNpmPackageName,
  parseSemVer,
  readBucketEntries,
  requestListener,
} from "../../monitor/server.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-monitor-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

function makeRequest(options: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
}): IncomingMessage {
  const stream = Readable.from(options.body !== undefined ? [Buffer.from(options.body)] : []);
  return Object.assign(stream, {
    method: options.method,
    url: options.url,
    headers: options.headers ?? {},
  }) as unknown as IncomingMessage;
}

function makeResponse() {
  let status = 200;
  let headers: Record<string, string | number> = {};
  const chunks: Buffer[] = [];
  const res = {
    writeHead(code: number, hdrs?: Record<string, string | number>) {
      status = code;
      if (hdrs) headers = hdrs;
      return this;
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return this;
    },
  } as unknown as ServerResponse;

  return {
    res,
    read() {
      const text = Buffer.concat(chunks).toString("utf8");
      return { status, headers, text, json: () => JSON.parse(text) as Record<string, unknown> };
    },
  };
}

describe("monitor server security and helpers", () => {
  it("enforces local Host, CSRF origin, and exact application/json media type", async () => {
    // GET / serves HTML with CSP header
    const htmlReq = makeRequest({
      method: "GET",
      url: "/",
      headers: { host: "127.0.0.1:4177" },
    });
    const htmlRes = makeResponse();
    await requestListener(htmlReq, htmlRes.res);
    const served = htmlRes.read();
    assert.equal(served.status, 200);
    assert.ok(String(served.headers["Content-Security-Policy"]).includes("default-src 'self'"));

    // Cross-origin POST /api/refresh rejected with 403
    const evilOriginReq = makeRequest({
      method: "POST",
      url: "/api/refresh",
      headers: {
        host: "127.0.0.1:4177",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
    });
    const evilOriginRes = makeResponse();
    await requestListener(evilOriginReq, evilOriginRes.res);
    assert.equal(evilOriginRes.read().status, 403);

    // Media-type prefix bypass like application/json-patch+json rejected
    const badCtReq = makeRequest({
      method: "POST",
      url: "/api/refresh",
      headers: {
        host: "127.0.0.1:4177",
        origin: "http://127.0.0.1:4177",
        "content-type": "application/json-patch+json",
      },
    });
    assert.equal(isAllowedMutationRequest(badCtReq), false);
    const badCtRes = makeResponse();
    await requestListener(badCtReq, badCtRes.res);
    assert.equal(badCtRes.read().status, 403);

    // Valid charset parameter allowed
    const validCtReq = makeRequest({
      method: "POST",
      url: "/api/update",
      headers: {
        host: "localhost:4177",
        origin: "http://localhost:4177",
        "content-type": "application/json; charset=utf-8",
      },
    });
    assert.equal(isAllowedMutationRequest(validCtReq), true);

    // Non-local Host rejected with 403
    const badHostReq = makeRequest({
      method: "GET",
      url: "/api/packages",
      headers: { host: "evil.example" },
    });
    const badHostRes = makeResponse();
    await requestListener(badHostReq, badHostRes.res);
    assert.equal(badHostRes.read().status, 403);

    // Invalid JSON body returns 400 rather than 500
    const badJsonReq = makeRequest({
      method: "POST",
      url: "/api/update",
      headers: {
        host: "127.0.0.1:4177",
        origin: "http://127.0.0.1:4177",
        "content-type": "application/json",
      },
      body: "{not valid",
    });
    const badJsonRes = makeResponse();
    await requestListener(badJsonReq, badJsonRes.res);
    assert.equal(badJsonRes.read().status, 400);

    // Oversized JSON body (> 1 MiB) returns 413 Payload Too Large
    const bigReq = makeRequest({
      method: "POST",
      url: "/api/update",
      headers: {
        host: "127.0.0.1:4177",
        origin: "http://127.0.0.1:4177",
        "content-type": "application/json",
      },
      body: "x".repeat(1024 * 1024 + 16),
    });
    const bigRes = makeResponse();
    await requestListener(bigReq, bigRes.res);
    assert.equal(bigRes.read().status, 413);
  });

  it("validates GET /api/versions?name= and rejects traversal paths with 400", async () => {
    assert.equal(isValidNpmPackageName("react"), true);
    assert.equal(isValidNpmPackageName("@types/node"), true);
    assert.equal(isValidNpmPackageName("../etc"), false);
    assert.equal(isValidNpmPackageName("@scope/pkg/extra"), false);

    for (const badName of ["../etc", "@scope/pkg/extra", "foo\\bar", ""]) {
      const req = makeRequest({
        method: "GET",
        url: `/api/versions?name=${encodeURIComponent(badName)}`,
        headers: { host: "127.0.0.1:4177" },
      });
      const res = makeResponse();
      await requestListener(req, res.res);
      assert.equal(res.read().status, 400, `expected 400 for ${badName}`);
    }
  });

  it("computes per-manifest latestPatch/latestMinor and compares SemVer prereleases per SemVer 2.0.0", () => {
    const cachedDoc = {
      ok: true as const,
      cachedAt: Date.now(),
      latest: "3.0.0",
      versions: ["3.0.0", "2.2.0", "2.0.5", "2.0.0", "1.4.0", "1.0.5", "1.0.0"],
      deprecatedByVersion: {},
      packageDeprecated: false as const,
    };

    const forV1 = computeRegistryInfoForDeclaration(cachedDoc, "^1.0.0");
    assert.equal(forV1.latestPatch, "1.0.5");
    assert.equal(forV1.latestMinor, "1.4.0");
    assert.equal(forV1.latestMajor, "3.0.0");
    assert.equal(forV1.classification, "major-available");

    const forV2 = computeRegistryInfoForDeclaration(cachedDoc, "^2.0.0");
    assert.equal(forV2.latestPatch, "2.0.5");
    assert.equal(forV2.latestMinor, "2.2.0");
    assert.equal(forV2.latestMajor, "3.0.0");

    const beta2 = parseSemVer("1.0.0-beta.2");
    const beta10 = parseSemVer("1.0.0-beta.10");
    const numOnly = parseSemVer("1.0.0-1");
    const alpha = parseSemVer("1.0.0-alpha");
    const stable = parseSemVer("1.0.0");
    assert.ok(beta2 && beta10 && numOnly && alpha && stable);
    assert.ok(compareSemVer(beta10, beta2) > 0);
    assert.ok(compareSemVer(alpha, numOnly) > 0);
    assert.ok(compareSemVer(stable, beta10) > 0);
  });

  it("parses flexible defineRecipe blocks, single/double quotes, and ignores comments", () => {
    const source = [
      'import { defineRecipe } from "../define.js";',
      "export default defineRecipe (",
      "  {",
      '    id: "demo",',
      "    packages: {",
      '      // "commented-pkg": "^9.9.9",',
      "      'single-quoted': '^1.0.0',",
      '      /* "block-commented": "^8.8.8", */',
      '      "@scope/pkg": "~2.1.0",',
      "    },",
      "  },",
      ");",
    ].join("\n");

    const range = findRecipeBlockRange(source, "demo");
    const bucket = findBucket(source.slice(range.start, range.end + 1), "dependencies", null);
    assert.ok(bucket);
    const entries = readBucketEntries(bucket.block);
    assert.deepEqual(entries, {
      "single-quoted": "^1.0.0",
      "@scope/pkg": "~2.1.0",
    });
  });

  it("rolls back both package.json and recipe .ts edits on bulk failure", async () => {
    const dir = fs.mkdtempSync(path.join(workRoot, "rollback-"));
    const pkgPath = path.join(dir, "package.json");
    const recipePath = path.join(dir, "demo.ts");

    const originalPkg = `${JSON.stringify({ name: "app", dependencies: { react: "^18.2.0" } }, null, 2)}\n`;
    const originalRecipe = [
      "export default defineRecipe({",
      "  packages: {",
      "    // react: '^17.0.0',",
      "    react: '^18.2.0',",
      "  },",
      "});",
      "",
    ].join("\n");

    fs.writeFileSync(pkgPath, originalPkg, "utf8");
    fs.writeFileSync(recipePath, originalRecipe, "utf8");

    const discover = () => [
      {
        id: "apps/demo",
        name: "app",
        label: "app",
        kind: "workspace" as const,
        tags: [],
        tagKind: null,
        relativePath: "apps/demo/package.json",
        absolutePath: pkgPath,
      },
      {
        id: "recipe/demo",
        name: "demo",
        label: "recipe/demo",
        kind: "recipe" as const,
        tags: [],
        tagKind: null,
        relativePath: "recipes/demo.ts",
        absolutePath: recipePath,
        recipeId: "demo",
      },
    ];

    const updates = [
      {
        manifestId: "recipe/demo",
        dependency: "react",
        depType: "dependencies",
        targetVersion: "18.3.1",
      },
      {
        manifestId: "apps/demo",
        dependency: "react",
        depType: "dependencies",
        targetVersion: "18.3.1",
      },
    ];

    // Simulated pnpm install failure must roll back BOTH package.json and demo.ts
    await assert.rejects(
      executeBulkUpdates(updates, {
        dryRun: false,
        discover,
        runInstall: async () => {
          throw new Error("simulated install failure");
        },
      }),
      /simulated install failure/,
    );
    assert.equal(fs.readFileSync(pkgPath, "utf8"), originalPkg);
    assert.equal(fs.readFileSync(recipePath, "utf8"), originalRecipe);

    // When install succeeds, recipe keeps lockfileSynced: false while package.json is true
    const results = await executeBulkUpdates(updates, {
      dryRun: false,
      discover,
      runInstall: async () => {},
    });
    assert.equal(results[0]?.lockfileSynced, false);
    assert.equal(results[1]?.lockfileSynced, true);
    assert.match(fs.readFileSync(recipePath, "utf8"), /react: '\^18\.3\.1'/);
    assert.equal(JSON.parse(fs.readFileSync(pkgPath, "utf8")).dependencies.react, "^18.3.1");
  });
});
