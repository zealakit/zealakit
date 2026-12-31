import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { buildStagePacket, resolveYieldDecision } from "@zealakit/core/internal";

import {
  PRODUCT_CONTEXT_PATH,
  readProductContext,
} from "../../internal/core/src/project/product-context.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

function sample(label: string) {
  return {
    schemaVersion: 1,
    productId: "contacts",
    audience: "Freelancers",
    brand: { primaryColor: "#112233", voice: "Plain" },
    terminology: [
      { term: "CSV", definition: "Comma-separated values" },
      { term: "Sync", definition: "Copy between devices" },
    ],
    features: [
      { id: "F-EXPORT", label, status: "released", acceptance: "Download CSV." },
      { id: "F-SYNC", label: "Cloud sync", status: "proposed", acceptance: "Sync contacts." },
    ],
  };
}

function writeContext(root: string, value: unknown) {
  const file = path.join(root, PRODUCT_CONTEXT_PATH);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

test("projects use only their selected feature and relevant terms", (t) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "zlk-context-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const schema = JSON.parse(
    fs.readFileSync(new URL("../../schema/product-context.schema.json", import.meta.url), "utf8"),
  );
  for (const label of ["Export contacts", "Download clients"]) {
    const root = path.join(base, label);
    const fixture = sample(label);
    assert.deepEqual(validateJsonSchema(fixture, schema), []);
    writeContext(root, fixture);
    const yieldDecision = resolveYieldDecision({ stage: "analyze", configMode: "auto" });
    assert.equal(buildStagePacket("analyze", root, yieldDecision).productContext, undefined);
    const selection = buildStagePacket("analyze", root, yieldDecision, {
      featureId: "F-EXPORT",
    }).productContext;
    assert.ok(selection?.ok);
    assert.equal(selection.context.feature.label, label);
    assert.equal(selection.context.feature.status, "released");
    assert.deepEqual(selection.context.terminology, [fixture.terminology[0]]);
    assert.equal(JSON.stringify(selection).includes("F-SYNC"), false);
  }
});

test("rejects invalid context and escaping symlinks without writing", (t) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "zlk-context-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, "project");
  const fixture = sample("Export");
  const file = path.join(root, PRODUCT_CONTEXT_PATH);
  writeContext(root, fixture);
  const check = (code: string, featureId = "F-EXPORT") => {
    const result = readProductContext(root, featureId);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, code);
  };
  check("PRODUCT_FEATURE_UNKNOWN", "F-MISSING");
  writeContext(root, { ...fixture, schemaVersion: 2 });
  check("PRODUCT_CONTEXT_INVALID");
  writeContext(root, { ...fixture, features: [fixture.features[0], fixture.features[0]] });
  const invalid = fs.readFileSync(file);
  check("PRODUCT_CONTEXT_INVALID");
  assert.deepEqual(fs.readFileSync(file), invalid);
  writeContext(base, fixture);
  fs.unlinkSync(file);
  fs.symlinkSync(path.join(base, PRODUCT_CONTEXT_PATH), file);
  check("PRODUCT_CONTEXT_UNREADABLE");
  assert.ok(fs.lstatSync(file).isSymbolicLink());
});
