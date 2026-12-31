import { readTextInsideRoot } from "@zealakit/zlk-sdk/fs";

import { inspectProductArtifacts } from "../project/product-artifacts.js";
import { PRODUCT_CONTEXT_PATH, readProductContext } from "../project/product-context.js";
import type { WorkflowPacket } from "./workflow.js";

const limit = 4096;

function bounded(text: string, size = 320): string {
  return Array.from(text.replace(/[\r\n\t]/g, " "))
    .slice(0, size)
    .join("");
}

export function buildWorkflowSummary(packet: WorkflowPacket, featureId: string) {
  const context = readProductContext(packet.cwd, featureId);
  const artifacts = context.ok ? (inspectProductArtifacts(packet.cwd, featureId) ?? []) : [];
  const pending = artifacts.find(({ status }) => status !== "verified");
  const stale = artifacts.find(({ status }) => status === "stale" || status === "review-required");
  const gates = packet.gates.filter(({ status }) => status === "blocked");
  const diagnostics: { code: string; remediation: string }[] = gates.map(({ id, reason }) => ({
    code: id,
    remediation: bounded(reason ?? "Resolve the workflow approval gate."),
  }));
  if (packet.haltReason) {
    diagnostics.unshift({
      code: packet.haltReason,
      remediation: bounded(
        gates[0]?.reason ??
          (packet.haltReason === "missing-satellite"
            ? "Inspect the full workflow packet and install the required pack with approval."
            : "Inspect the full workflow packet and resolve the blocker before continuing."),
      ),
    });
  }
  if (!context.ok) diagnostics.push({ code: context.code, remediation: context.message });
  const blocked = Boolean(packet.haltReason || gates.length || !packet.ok || !context.ok);
  const status = blocked
    ? "blocked"
    : stale
      ? "stale"
      : pending
        ? "pending"
        : artifacts.length
          ? "verified"
          : "ready";
  const nextAction = blocked
    ? (diagnostics[0]?.remediation ?? "Inspect the full workflow packet.")
    : stale
      ? `Review ${stale.path} and refresh its evidence.`
      : pending
        ? `Prepare or review ${pending.path}, then run review --check-artifacts for this feature.`
        : status === "verified"
          ? "All recorded artifacts for this feature are verified."
          : (packet.delegations[0]?.invocation ??
            packet.steps.find(({ state }) => state === "active")?.command ??
            "Select a workflow step.");
  const result = {
    schemaVersion: 1 as const,
    ok: !blocked,
    status,
    featureId: bounded(featureId, 64),
    refs: [
      ...new Set([
        PRODUCT_CONTEXT_PATH,
        ...(artifacts.length ? ["docs/product/artifacts.json"] : []),
        ...packet.sharedAnalyze.discoveredInputs.analysisDocs,
      ]),
    ],
    evidence: artifacts.flatMap(({ id, status: artifactStatus }) => {
      const rel =
        artifactStatus === "verified"
          ? `docs/product/evidence/${id}.accepted.json`
          : `docs/product/evidence/${id}.json`;
      return readTextInsideRoot(packet.cwd, rel, { maxBytes: 16384 }) ? [rel] : [];
    }),
    diagnostics,
    omittedCount: 0,
    nextAction: bounded(nextAction),
  };
  result.refs = result.refs.filter((ref) => {
    if (Buffer.byteLength(ref) <= 320) return true;
    result.omittedCount++;
    return false;
  });
  while (Buffer.byteLength(JSON.stringify(result) + "\n") > limit) {
    if (result.refs.length > 1) result.refs.pop();
    else if (result.evidence.length) result.evidence.pop();
    else result.diagnostics.pop();
    result.omittedCount++;
  }
  return result;
}
