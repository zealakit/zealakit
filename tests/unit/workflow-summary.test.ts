import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  buildWorkflowPacket,
  buildWorkflowSummary,
  checkProductArtifacts,
  initProductArtifacts,
  recordProductArtifact,
} from "@zealakit/core/internal";

import { validateJsonSchema } from "../helpers/json-schema.js";

test("compact handoff preserves decisions and bounds UTF-8 output across a cold resume", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "zlk-summary-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const docs = path.join(root, "docs/product");
  fs.mkdirSync(docs, { recursive: true });
  const context = JSON.stringify({
    schemaVersion: 1,
    productId: "contacts",
    audience: "Freelancers",
    brand: { primaryColor: "#215940", voice: "Plain" },
    terminology: [{ term: "CSV", definition: "Comma-separated values" }],
    features: [
      { id: "F-EXPORT", label: "Export contacts", status: "released", acceptance: "Download CSV." },
    ],
  });
  fs.writeFileSync(path.join(docs, "context.json"), context);
  const schema = JSON.parse(
    fs.readFileSync(new URL("../../schema/workflow-summary.schema.json", import.meta.url), "utf8"),
  );
  const totals = { full: 0, compact: 0 };
  for (const steps of ["analyze", "review", "analyze,review"]) {
    const full = buildWorkflowPacket(root, { branch: "both", steps, dryRun: true, mode: "lite" });
    const summary = buildWorkflowSummary(full, "F-EXPORT");
    assert.deepEqual(validateJsonSchema(summary, schema), []);
    assert.equal(summary.status, "ready");
    assert.equal(
      summary.nextAction,
      full.delegations[0]?.invocation ??
        full.steps.find(({ state }) => state === "active")?.command,
    );
    const readBytes = fs.statSync(path.join(root, summary.refs[0]!)).size;
    const workflowSkillBytes = fs.statSync(
      new URL("../../skills/progressive/workflow/SKILL.md", import.meta.url),
    ).size;
    totals.full +=
      Buffer.byteLength(JSON.stringify(full, null, 2) + "\n") + readBytes + workflowSkillBytes;
    totals.compact +=
      Buffer.byteLength(JSON.stringify(summary) + "\n") + readBytes + workflowSkillBytes;
  }
  assert.ok(totals.compact <= totals.full * 0.8, JSON.stringify(totals));
  t.diagnostic(JSON.stringify({ ...totals, deterministicModelRequests: 0 }));
  const blocked = buildWorkflowPacket(root, { branch: "both", steps: "analyze", dryRun: true });
  blocked.ok = false;
  blocked.haltReason = "gate-unapproved";
  blocked.gates = [
    {
      id: "step-approval",
      status: "blocked",
      approved: false,
      required: true,
      reason: "Approve the analyze step.",
    },
  ];
  blocked.sharedAnalyze.discoveredInputs.analysisDocs = Array.from(
    { length: 64 },
    (_, index) => `docs/product/${index}-${"漢".repeat(90)}.md`,
  );
  const summary = buildWorkflowSummary(blocked, "F-EXPORT");
  assert.equal(summary.status, "blocked");
  assert.equal(summary.nextAction, "Approve the analyze step.");
  assert.ok(summary.omittedCount > 0);
  assert.ok(Buffer.byteLength(JSON.stringify(summary) + "\n") <= 4096);
  assert.equal(buildWorkflowSummary(blocked, "F-UNKNOWN").ok, false);
});

test("summary evidence points at existing files for the reported state", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "zlk-summary-evidence-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "docs/product"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "docs/product/context.json"),
    JSON.stringify({
      schemaVersion: 1,
      productId: "contacts",
      audience: "Freelancers",
      brand: { primaryColor: "#215940", voice: "Plain" },
      terminology: [],
      features: [
        {
          id: "F-EXPORT",
          label: "Export contacts",
          status: "released",
          acceptance: "Download CSV.",
        },
      ],
    }),
  );
  const packet = () =>
    buildWorkflowPacket(root, { branch: "both", steps: "review", dryRun: true, mode: "lite" });
  initProductArtifacts(root, "F-EXPORT", false);
  assert.deepEqual(buildWorkflowSummary(packet(), "F-EXPORT").evidence, []);

  const write = (rel: string, data: string) => {
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  };
  write("docs/user/export.md", "Export contacts");
  write("docs/launch/index.html", "<h1>Export contacts</h1>");
  write("dist/index.html", '<script src="/assets/main.js"></script><link href="/assets/main.css">');
  write("dist/assets/main.js", "export {};");
  write("dist/assets/main.css", "body{color:red}");
  checkProductArtifacts(root, "F-EXPORT");
  const checked = buildWorkflowSummary(packet(), "F-EXPORT").evidence;
  assert.ok(checked.includes("docs/product/evidence/guide.json"));
  assert.equal(
    checked.every((rel) => fs.existsSync(path.join(root, rel))),
    true,
  );
  assert.equal(
    checked.some((rel) => rel.endsWith(".accepted.json")),
    false,
  );

  recordProductArtifact(root, "guide", false);
  const accepted = buildWorkflowSummary(packet(), "F-EXPORT").evidence;
  assert.ok(accepted.includes("docs/product/evidence/guide.accepted.json"));
  assert.equal(accepted.includes("docs/product/evidence/guide.json"), false);
  assert.equal(
    accepted.every((rel) => fs.existsSync(path.join(root, rel))),
    true,
  );
});
