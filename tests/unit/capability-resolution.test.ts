import "../register.js";
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getRecipe,
  parseRecipeData,
  registerRecipe,
  resolveRecipeCapability,
} from "@zealakit/core/internal";

test("resolves installed and compatible capability candidates without certifying them", () => {
  const fetch = resolveRecipeCapability("fetch-client", "vite-react", ["axios"]);
  assert.equal(fetch.chosenId, "axios");
  assert.equal(fetch.eligible[0]?.installed, true);
  const rejected = resolveRecipeCapability("relational-storage", "vite-react", []);
  assert.equal(rejected.chosenId, null);
  assert.equal(rejected.rejected[0]?.id, "drizzle-orm");
  assert.ok(rejected.rejected[0]?.reasons.length);
  const database = resolveRecipeCapability("relational-storage", "hono", []);
  assert.equal(database.chosenId, "drizzle-orm");
  assert.equal(database.eligible[0]?.status, "pending");
  assert.ok(database.eligible[0]?.capability.manualSteps?.length);
});

test("requires selection when two eligible candidates share an intent", () => {
  const original = getRecipe("axios");
  assert.ok(original?.capability);
  registerRecipe({ ...original, id: "custom-fetch", path: "node/axios" });
  const result = resolveRecipeCapability("fetch-client", "vite-react", []);
  assert.equal(result.chosenId, null);
  assert.deepEqual(
    result.eligible.map(({ id }) => id),
    ["axios", "custom-fetch"],
  );
});

test("external metadata can provide intents without inventing verification rules", () => {
  const json = {
    schemaVersion: 1,
    id: "external-fetch",
    name: "Fetch",
    category: "fetcher",
    supportedScopes: "all",
    provides: ["fetch-client"],
  };
  const options = { dir: "unused" };
  const parsed = parseRecipeData(json, options);
  assert.ok(parsed.ok);
  assert.deepEqual(parsed.recipe.capability?.verification, []);
  assert.equal(
    parseRecipeData({ ...json, verification: ["arbitrary-command"] }, options).ok,
    false,
  );
  assert.equal(parseRecipeData({ ...json, provides: ["a".repeat(65)] }, options).ok, false);
});
