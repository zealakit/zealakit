import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { createZealakit, nodeEcosystem } from "../../internal/api/src/index.js";
import { productDiscipline } from "../../internal/discipline-product/src/index.js";
import { createMcpServer } from "../../internal/mcp/src/server.js";
import { buildApiPayloads } from "../helpers/security-payloads.js";

async function callMcp(
  server: ReturnType<typeof createMcpServer>,
  name: string,
  args: Record<string, unknown> = {},
) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
  const text = response.result.content[0]?.text ?? "";
  return { isError: response.result.isError === true, text, json: () => JSON.parse(text) };
}

describe("Plan 35: security surface — api", () => {
  const payloads = buildApiPayloads();

  it("bounds MCP query inputs, resists ReDoS, and prevents list_recipes/list_skills cross-pollution", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-api-"));
    try {
      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      const server = createMcpServer({ root: tmp, version: "0.0.0-test", zealakit: zk });

      // Oversized query rejected
      const overRecipes = await callMcp(server, "list_recipes", { query: payloads.oversizedQuery });
      assert.equal(overRecipes.isError, true);

      const overSkills = await callMcp(server, "list_skills", { query: payloads.oversizedQuery });
      assert.equal(overSkills.isError, true);

      // ReDoS-like query stays literal and completes fast
      const start = performance.now();
      const redosRecipes = await callMcp(server, "list_recipes", { query: payloads.redosQuery });
      const redosSkills = await callMcp(server, "list_skills", { query: payloads.redosQuery });
      const elapsed = performance.now() - start;
      assert.equal(redosRecipes.isError, false);
      assert.equal(redosSkills.isError, false);
      assert.ok(elapsed < 50, `Literal query handling exceeded 50ms (${elapsed.toFixed(1)}ms)`);

      // Unknown properties rejected
      const unknownArg = await callMcp(server, "list_skills", { extraField: true });
      assert.equal(unknownArg.isError, true);

      // Traversal in projectDir rejected
      for (const badPath of payloads.traversalPaths) {
        const res = await callMcp(server, "list_skills", { projectDir: badPath });
        assert.equal(res.isError, true, `Expected traversal path '${badPath}' to fail`);
      }

      // list_recipes never leaks discipline skills
      const recipes = await callMcp(server, "list_recipes", { query: "ba" });
      assert.equal(recipes.isError, false);
      const data = recipes.json() as Array<{ id: string }>;
      assert.equal(
        data.some((r) => r.id === "ba" || r.id === "uxui"),
        false,
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("blocks path traversal in docCheck/designSystem/contracts and emits secret-free error payloads", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-api-doc-"));
    const savedEnv = new Map<string, string | undefined>();
    try {
      for (const [k, v] of Object.entries(payloads.syntheticSecrets)) {
        savedEnv.set(k, process.env[k]);
        process.env[k] = v;
      }

      fs.writeFileSync(
        path.join(tmp, "zealakit.json"),
        JSON.stringify({
          schemaVersion: 1,
          ecosystem: "node",
          template: "vite-react",
          uiFramework: "react",
          styling: "tailwind",
          requestedRecipes: [],
          recipes: [],
          disciplines: ["product"],
          createdAt: "2026-12-23T00:00:00.000Z",
          kitVersion: "1.0.0-beta.12",
        }),
      );
      fs.writeFileSync(
        path.join(tmp, "package.json"),
        JSON.stringify({ name: "sec-api", private: true }),
      );
      fs.mkdirSync(path.join(tmp, "docs/product"), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, "docs/product/escape.md"),
        `---
schemaVersion: 1
docType: ux-spec
id: UX-ESC
title: Escape Test
status: active
surfaceMode: read
designSystem: ../../../etc/passwd
contracts:
  - ../../../etc/shadow
---

## Overview & Surface Context
Test.

## Component & Slot Map
Test.

## State Matrix
| default | Ok |
| loading | Ok |
| error | Ok |
| responsive | Ok |

## Accessibility & Keyboard
Ok.

## Microcopy & Flows
Ok.
`,
      );

      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      const server = createMcpServer({ root: tmp, version: "0.0.0-test", zealakit: zk });
      const res = await callMcp(server, "check", {});
      assert.equal(res.isError, false);
      assert.match(res.text, /DOC_UX_SYSTEM_REF_INVALID/);
      assert.match(res.text, /DOC_CONTRACT_MISSING/);
      for (const secret of Object.values(payloads.syntheticSecrets)) {
        assert.equal(res.text.includes(secret), false, "MCP check output leaked synthetic secret");
      }

      const errRes = await callMcp(server, "check", { projectDir: "../../outside" });
      assert.equal(errRes.isError, true);
      for (const secret of Object.values(payloads.syntheticSecrets)) {
        assert.equal(
          errRes.text.includes(secret),
          false,
          "MCP error output leaked synthetic secret",
        );
      }
    } finally {
      for (const [k, v] of savedEnv.entries()) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
