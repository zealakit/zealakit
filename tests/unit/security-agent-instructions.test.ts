import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  buildStackPlan,
  executeStackPlan,
  getAllTemplateIds,
  getTemplateDir,
  PACKAGE_ROOT,
} from "@zealakit/core/internal";

describe("Plan 30-4: agent instructions, skill gates & AI templates", () => {
  it("includes Security & Trust Boundaries in every template AGENTS.md and generated monorepo root", () => {
    for (const templateId of getAllTemplateIds()) {
      const agentsPath = path.join(getTemplateDir(templateId), "AGENTS.md");
      if (!fs.existsSync(agentsPath)) continue;
      const content = fs.readFileSync(agentsPath, "utf-8");
      assert.ok(
        content.includes("## Security & Trust Boundaries"),
        `Template '${templateId}' AGENTS.md missing Security & Trust Boundaries`,
      );
      assert.match(content, /untrusted data/i);
      assert.match(content, /explicit user confirmation/i);
    }

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-stack-"));
    try {
      const plan = buildStackPlan(
        "sec-stack",
        [
          { name: "web", templateId: "vite-react", recipeIds: [] },
          { name: "api", templateId: "hono", recipeIds: [] },
        ],
        { cwd: tmp, mode: "monorepo" },
      );
      executeStackPlan(plan);
      const rootAgents = fs.readFileSync(path.join(tmp, "sec-stack", "AGENTS.md"), "utf-8");
      assert.ok(rootAgents.includes("## Security & Trust Boundaries"));
      assert.match(rootAgents, /untrusted data/i);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("requires confirmation before CLI upgrades and audits companion plugins in skills/zealakit", () => {
    const skill = fs.readFileSync(path.join(PACKAGE_ROOT, "skills/zealakit/SKILL.md"), "utf-8");
    const ref = fs.readFileSync(path.join(PACKAGE_ROOT, "skills/zealakit/reference.md"), "utf-8");
    assert.equal(skill.includes("Upgrade automatically via the matching install method"), false);
    assert.equal(ref.includes("auto-upgrade only within the same major version"), false);
    assert.match(skill, /zealakit skill audit/);
    assert.match(skill, /untrusted data/i);
  });

  it("hardens py-ai-rag and py-ai-agent templates against prompt injection and unvalidated tools", () => {
    const ragDir = getTemplateDir("py-ai-rag");
    const ragPrompts = fs.readFileSync(path.join(ragDir, "src/app/prompts.py"), "utf-8");
    const ragRetrieval = fs.readFileSync(path.join(ragDir, "src/app/retrieval.py"), "utf-8");
    const ragProviders = fs.readFileSync(path.join(ragDir, "src/app/providers.py"), "utf-8");
    assert.match(ragProviders, /system_prompt: str, user_prompt: str/);
    assert.match(ragRetrieval, /<retrieved_context>/);
    assert.match(ragPrompts, /untrusted reference data/);

    const agentDir = getTemplateDir("py-ai-agent");
    const agentState = fs.readFileSync(path.join(agentDir, "src/app/state.py"), "utf-8");
    const agentTools = fs.readFileSync(path.join(agentDir, "src/app/tools.py"), "utf-8");
    const agentGuardrails = fs.readFileSync(path.join(agentDir, "src/app/guardrails.py"), "utf-8");
    const agentRunner = fs.readFileSync(path.join(agentDir, "src/app/runner.py"), "utf-8");
    assert.match(agentState, /class AgentMessage/);
    assert.match(agentTools, /requires_approval: bool = False/);
    assert.match(agentTools, /model_validate/);
    assert.match(agentGuardrails, /assert_time_budget/);
    assert.match(agentRunner, /untrusted_tool_output/);
  });
});
