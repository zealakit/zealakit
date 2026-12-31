import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";

import {
  checkProductArtifacts,
  initProductArtifacts,
  inspectProductArtifacts,
  recordProductArtifact,
} from "@zealakit/core/internal";
import type { ProductArtifact } from "@zealakit/zlk-sdk/artifacts";

import { validateJsonSchema } from "../helpers/json-schema.js";

const inventory = "docs/product/artifacts.json";
const contextFile = "docs/product/context.json";
const context = {
  schemaVersion: 1,
  productId: "contact-desk",
  audience: "Freelancers",
  brand: { primaryColor: "#215940", voice: "Plain" },
  terminology: [],
  features: [
    { id: "F-EXPORT", label: "Export contacts", status: "released", acceptance: "Download CSV." },
    { id: "F-OTHER", label: "View contacts", status: "released", acceptance: "See a list." },
  ],
};

function fixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "zlk-artifacts-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, data: string | object) => {
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, typeof data === "string" ? data : JSON.stringify(data));
  };
  write(contextFile, context);
  return { root, write };
}

test("previews without writes and resumes with digest-bound evidence", (t) => {
  const { root, write } = fixture(t);
  const entries = initProductArtifacts(root, "F-EXPORT", true);
  const schema = JSON.parse(
    fs.readFileSync(new URL("../../schema/product-artifacts.schema.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(validateJsonSchema({ schemaVersion: 1, entries }, schema), []);
  assert.equal(fs.existsSync(path.join(root, inventory)), false);
  assert.equal(inspectProductArtifacts(root), undefined);
  initProductArtifacts(root, "F-EXPORT", false);
  write("docs/user/export.md", "# Export contacts\nClick the export link.");
  write("docs/launch/index.html", "<h1>Export contacts</h1>");
  write("dist/index.html", '<script src="/assets/main.js"></script><link href="/assets/main.css">');
  write("dist/assets/main.js", "export {};");
  write("dist/assets/main.css", "body{color:red}");
  write("docs/launch/export.png", "pending capture");
  write("docs/launch/export.webm", "pending recording");
  const evidence = checkProductArtifacts(root, "F-EXPORT");
  assert.ok(
    evidence
      .find(({ artifactId }) => artifactId === "screenshot")
      ?.checks.some(({ status }) => status !== "pass"),
  );
  const accepted = recordProductArtifact(root, "app", false);
  assert.equal(accepted.status, "verified");
  recordProductArtifact(root, "guide", false);
  recordProductArtifact(root, "page", false);
  assert.throws(() => recordProductArtifact(root, "demo", false), /approve-creative/);
  assert.throws(() => recordProductArtifact(root, "demo", true), /incomplete/);

  const states = () =>
    Object.fromEntries(inspectProductArtifacts(root)!.map(({ id, status }) => [id, status]));
  const before = inspectProductArtifacts(root)!;
  write("dist/assets/main.css", "body{color:blue}");
  assert.equal(states().app, "stale");
  assert.equal(states().guide, "verified");
  for (const id of ["screenshot", "demo"]) {
    assert.notEqual(
      inspectProductArtifacts(root)!.find((item) => item.id === id)?.inputDigest,
      before.find((item) => item.id === id)?.inputDigest,
    );
  }
  write("docs/user/export.md", "# Export contacts\nManual edit.");
  assert.equal(states().guide, "review-required");
  const oldInventory = fs.readFileSync(path.join(root, inventory));
  assert.throws(() => recordProductArtifact(root, "guide", false), /stale/);
  assert.deepEqual(fs.readFileSync(path.join(root, inventory)), oldInventory);
  assert.match(fs.readFileSync(path.join(root, "docs/user/export.md"), "utf8"), /Manual edit/);
  fs.unlinkSync(path.join(root, "docs/launch/export.png"));
  assert.equal(states().screenshot, "pending");
});

test("feature edits scope drift and malformed reference graphs are rejected", (t) => {
  const { root, write } = fixture(t);
  const defaults = initProductArtifacts(root, "F-EXPORT", true);
  const guide = defaults.find(({ id }) => id === "guide")!;
  const unrelated: ProductArtifact = {
    ...guide,
    id: "other",
    path: "docs/user/other.md",
    featureIds: ["F-OTHER"],
  };
  write(inventory, { schemaVersion: 1, entries: [guide, unrelated] });
  write(guide.path, "Export contacts");
  write(unrelated.path, "View contacts");
  checkProductArtifacts(root, "F-EXPORT");
  checkProductArtifacts(root, "F-OTHER");
  recordProductArtifact(root, guide.id, false);
  recordProductArtifact(root, unrelated.id, false);
  write(contextFile, {
    ...context,
    features: [{ ...context.features[0], label: "Download CSV" }, context.features[1]],
  });
  assert.deepEqual(
    inspectProductArtifacts(root)?.map(({ status }) => status),
    ["stale", "verified"],
  );
  write(inventory, {
    schemaVersion: 1,
    entries: [
      { ...guide, upstreamIds: ["other"] },
      { ...unrelated, upstreamIds: ["guide"] },
    ],
  });
  assert.throws(() => inspectProductArtifacts(root), /cycle/);
  write(inventory, { schemaVersion: 1, entries: [{ ...guide, path: "../outside.md" }] });
  assert.throws(() => inspectProductArtifacts(root), /product-artifacts.schema.json/);
});

test("kind or path changes invalidate accepted evidence", (t) => {
  const { root, write } = fixture(t);
  initProductArtifacts(root, "F-EXPORT", false);
  write("docs/user/export.md", "Export contacts");
  checkProductArtifacts(root, "F-EXPORT");
  recordProductArtifact(root, "guide", false);
  assert.equal(inspectProductArtifacts(root)?.find(({ id }) => id === "guide")?.status, "verified");

  const registry = JSON.parse(fs.readFileSync(path.join(root, inventory), "utf8")) as {
    schemaVersion: 1;
    entries: ProductArtifact[];
  };
  const guide = registry.entries.find(({ id }) => id === "guide")!;
  guide.kind = "app";
  write(inventory, registry);
  assert.equal(inspectProductArtifacts(root)?.find(({ id }) => id === "guide")?.status, "stale");

  guide.kind = "guide";
  write("docs/user/export-copy.md", "Export contacts");
  guide.path = "docs/user/export-copy.md";
  write(inventory, registry);
  assert.equal(inspectProductArtifacts(root)?.find(({ id }) => id === "guide")?.status, "stale");
});

test("init rejects a feature the existing inventory does not cover", (t) => {
  const { root } = fixture(t);
  const proposed = initProductArtifacts(root, "F-OTHER", true);
  assert.ok(proposed.every(({ featureIds }) => featureIds.includes("F-OTHER")));
  const entries = initProductArtifacts(root, "F-EXPORT", false);
  const before = fs.readFileSync(path.join(root, inventory));
  assert.throws(
    () => initProductArtifacts(root, "F-OTHER", true),
    /does not include feature F-OTHER/,
  );
  assert.throws(
    () => initProductArtifacts(root, "F-OTHER", false),
    /does not include feature F-OTHER/,
  );
  assert.deepEqual(fs.readFileSync(path.join(root, inventory)), before);
  assert.deepEqual(initProductArtifacts(root, "F-EXPORT", false), entries);
  assert.throws(() => checkProductArtifacts(root, "F-OTHER"), /No artifacts match/);
});

test("competing inventory updates and symlinks fail without replacing data", (t) => {
  const { root, write } = fixture(t);
  initProductArtifacts(root, "F-EXPORT", false);
  write("docs/user/export.md", "Export contacts");
  const old = fs.readFileSync(path.join(root, inventory));
  fs.mkdirSync(path.join(root, "docs/product/.artifacts.lock"));
  assert.throws(() => checkProductArtifacts(root, "F-EXPORT"), /locked/);
  assert.deepEqual(fs.readFileSync(path.join(root, inventory)), old);
  fs.unlinkSync(path.join(root, "docs/user/export.md"));
  fs.symlinkSync("/outside-project.txt", path.join(root, "docs/user/export.md"));
  assert.throws(() => inspectProductArtifacts(root), /symbolic link/i);
});

test("only executable script sources count as app entry points", (t) => {
  const { root, write } = fixture(t);
  initProductArtifacts(root, "F-EXPORT", false);
  write("dist/assets/main.js", "export {};");
  for (const html of [
    '<!-- src="/assets/main.js" -->',
    '<!-- <script src="/assets/main.js"></script> -->',
    '<link rel="modulepreload" href="/assets/main.js">',
    '<script data-src="/assets/main.js"></script>',
    '<script type="application/json" src="/assets/main.js"></script>',
    "<script>const example = '<script src=\"/assets/main.js\">';</script>",
  ]) {
    write("dist/index.html", html);
    const evidence = checkProductArtifacts(root, "F-EXPORT");
    const app = evidence.find(({ artifactId }) => artifactId === "app");
    assert.equal(app?.checks.find(({ id }) => id === "built-assets")?.status, "fail", html);
    assert.throws(() => recordProductArtifact(root, "app", false), /incomplete/);
  }
});

test("Vite module scripts pass and commented assets do not affect verification", (t) => {
  const { root, write } = fixture(t);
  initProductArtifacts(root, "F-EXPORT", false);
  write(
    "dist/index.html",
    [
      '<!-- <script src="/assets/obsolete.js"></script> -->',
      '<script type="module" crossorigin src="/assets/main.js"></script>',
      '<link rel="stylesheet" crossorigin href="/assets/main.css">',
    ].join("\n"),
  );
  write("dist/assets/main.js", "export {};");
  write("dist/assets/main.css", "body{color:red}");
  checkProductArtifacts(root, "F-EXPORT");
  assert.equal(recordProductArtifact(root, "app", false).status, "verified");
  write("dist/assets/obsolete.js", "export {};");
  assert.equal(inspectProductArtifacts(root)?.find(({ id }) => id === "app")?.status, "verified");
});
