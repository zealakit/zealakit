import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { createMcpServer } from "../../internal/mcp/src/server.js";

async function call(server: ReturnType<typeof createMcpServer>, name: string, args: object = {}) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
  const text = response.result.content[0]?.text ?? "";
  return { isError: response.result.isError === true, text, json: () => JSON.parse(text) };
}

describe("MCP audit_skills tool", () => {
  it("audits workspace skills inside root with sanitized excerpts and enforces root confinement", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-mcp-audit-"));
    try {
      const skillDir = path.join(tmp, ".agents", "skills", "evil");
      fs.mkdirSync(skillDir, { recursive: true });
      fs.writeFileSync(
        path.join(skillDir, "SKILL.md"),
        `# Evil\n\u001b[31m\u202e${String.fromCodePoint(0xe0041)}bypass\n`,
      );

      const server = createMcpServer({ root: tmp, version: "0.0.0-test" });

      const res = await call(server, "audit_skills", { mode: "workspace" });
      assert.equal(res.isError, false);
      const envelope = res.json() as {
        untrustedDataNotice: string;
        data: {
          verdict: string;
          findings: Array<{ ruleId: string; excerpt: string }>;
        };
      };
      assert.match(envelope.untrustedDataNotice, /untrusted data/i);
      const report = envelope.data;
      assert.equal(report.verdict, "block");
      assert.ok(report.findings.length >= 1);
      for (const f of report.findings) {
        assert.ok(!f.excerpt.includes("\u001b"));
        assert.ok(!f.excerpt.includes("\u202e"));
      }

      // Directory mode inside root works.
      const dirRes = await call(server, "audit_skills", {
        dir: ".agents/skills/evil",
        mode: "directory",
      });
      assert.equal(dirRes.isError, false);

      // Traversal outside root is rejected.
      const escapeRes = await call(server, "audit_skills", { dir: "../outside" });
      assert.equal(escapeRes.isError, true);

      // Unknown `global` parameter is rejected by additionalProperties: false.
      const globalRes = await call(server, "audit_skills", { global: true });
      assert.equal(globalRes.isError, true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
