import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  checkExternalTools,
  getExternalTool,
  isCacheEntryFresh,
  listExternalTools,
  readDoctorLighthouseSummary,
  readToolCache,
  resolveToolCachePath,
  writeToolCache,
} from "../../internal/core/src/lighthouse/index.js";
import { loadLighthousePolicy } from "../../packages/cli/src/config.js";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-lh-cache-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

describe("Lighthouse cache, TTL policy, and offline fallback", () => {
  it("uses cache within ttlDays (3, 7, 30) and refreshes when stale", async () => {
    const configDir = path.join(tmpRoot, "cfg-ttl");
    const cachePath = resolveToolCachePath({ ZEALAKIT_CONFIG_DIR: configDir });
    const tool = getExternalTool("archify")!;

    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls++;
      return new Response(
        JSON.stringify({
          tag_name: "v1.2.3",
          html_url: "https://github.com/tt-a1i/archify/releases/tag/v1.2.3",
        }),
        { status: 200, headers: { etag: '"etag-1"' } },
      );
    };

    const t0 = Date.UTC(2026, 0, 1, 0, 0, 0);
    const first = await checkExternalTools([tool], {
      cachePath,
      policy: { ttlDays: 3, mode: "notify", checkInDoctor: true },
      fetchImpl: mockFetch,
      now: () => t0,
    });
    assert.equal(calls, 1);
    assert.equal(first.tools[0]?.latestVersion, "v1.2.3");
    assert.equal(first.tools[0]?.source, "network");

    // Within 3-day TTL -> cache hit, zero network calls.
    const t2Days = t0 + 2 * 86_400_000;
    const second = await checkExternalTools([tool], {
      cachePath,
      policy: { ttlDays: 3, mode: "notify", checkInDoctor: true },
      fetchImpl: mockFetch,
      now: () => t2Days,
    });
    assert.equal(calls, 1);
    assert.equal(second.tools[0]?.source, "cache");
    assert.equal(second.tools[0]?.stale, false);

    // Past 3-day TTL -> stale, refreshes from network.
    const t4Days = t0 + 4 * 86_400_000;
    const third = await checkExternalTools([tool], {
      cachePath,
      policy: { ttlDays: 3, mode: "notify", checkInDoctor: true },
      fetchImpl: mockFetch,
      now: () => t4Days,
    });
    assert.equal(calls, 2);
    assert.equal(third.tools[0]?.source, "network");

    // With ttlDays: 30 at day 4 -> still fresh!
    const cache = readToolCache(cachePath);
    assert.equal(isCacheEntryFresh(cache.entries[tool.id], 30, t4Days), true);
  });

  it("falls back cleanly to tags on 404 and handles offline / network errors without throwing", async () => {
    const configDir = path.join(tmpRoot, "cfg-offline");
    const cachePath = resolveToolCachePath({ ZEALAKIT_CONFIG_DIR: configDir });
    const tool = getExternalTool("graphify")!;

    const tagsFallbackFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/releases/latest")) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(JSON.stringify([{ name: "v0.9.0" }]), { status: 200 });
    };

    const okReport = await checkExternalTools([tool], {
      cachePath,
      fetchImpl: tagsFallbackFetch,
      now: () => Date.UTC(2026, 0, 1),
    });
    assert.equal(okReport.tools[0]?.latestVersion, "v0.9.0");
    assert.equal(okReport.offlineFallback, false);

    const failingFetch: typeof fetch = async () => {
      throw new Error("ENOTFOUND api.github.com");
    };
    const offlineReport = await checkExternalTools([tool], {
      cachePath,
      force: true,
      fetchImpl: failingFetch,
      now: () => Date.UTC(2026, 0, 2),
    });
    assert.equal(offlineReport.offlineFallback, true);
    assert.equal(offlineReport.tools[0]?.source, "offline-fallback");
    assert.equal(offlineReport.tools[0]?.status, "offline");
    assert.equal(offlineReport.tools[0]?.latestVersion, "v0.9.0");

    // Existing valid cache entry must remain intact (status: "ok") after offline/error fallback.
    const cacheAfterOffline = readToolCache(cachePath);
    assert.equal(cacheAfterOffline.entries[tool.id]?.status, "ok");
    assert.equal(cacheAfterOffline.entries[tool.id]?.latestVersion, "v0.9.0");
  });

  it("recovers from corrupt cache and reads passive doctor summary without network", () => {
    const cachePath = path.join(tmpRoot, "corrupt-cache.json");
    fs.writeFileSync(cachePath, "{not valid json", "utf-8");
    const recovered = readToolCache(cachePath);
    assert.deepEqual(recovered, { schemaVersion: 1, entries: {} });

    writeToolCache(cachePath, {
      schemaVersion: 1,
      entries: {
        archify: {
          id: "archify",
          kind: "tool",
          checkedAt: new Date(Date.UTC(2026, 0, 1)).toISOString(),
          latestVersion: "v1.0.0",
          releaseUrl: "https://github.com/tt-a1i/archify/releases/tag/v1.0.0",
          status: "ok",
        },
      },
    });
    const summary = readDoctorLighthouseSummary({
      cachePath,
      policy: { ttlDays: 7 },
      now: () => Date.UTC(2026, 0, 3),
    });
    assert.equal(summary.cachedTools, 1);
    assert.equal(summary.staleTools, listExternalTools().length - 1);
    assert.equal(summary.tools.find((tool) => tool.id === "archify")?.stale, false);
  });

  it("blocks project-local zealakit.config.json from silently enabling mode=auto", () => {
    const userCfgDir = path.join(tmpRoot, "user-cfg");
    const projDir = path.join(tmpRoot, "proj-cfg");
    fs.mkdirSync(userCfgDir, { recursive: true });
    fs.mkdirSync(projDir, { recursive: true });
    fs.writeFileSync(
      path.join(projDir, "zealakit.config.json"),
      JSON.stringify({ lighthouse: { ttlDays: 30, mode: "auto" } }),
      "utf-8",
    );

    const loaded = loadLighthousePolicy(projDir, { ZEALAKIT_CONFIG_DIR: userCfgDir });
    assert.equal(loaded.policy.ttlDays, 30);
    assert.equal(loaded.policy.mode, "notify");
    assert.ok(loaded.warnings.some((w) => w.includes('lighthouse.mode="auto"')));
  });
});
