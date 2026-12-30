import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const PLUGIN_DIR = path.join(REPO_ROOT, "plugins/deepseek");
const HOST_MODULE = path.join(REPO_ROOT, "plugins/dsh-host/index.js");
const COMMANDS_DIR = path.join(REPO_ROOT, "skills/zealakit/commands");

const COMMAND_NAMES = [
  "zlk-3d",
  "zlk-analyze",
  "zlk-code",
  "zlk-create-audio",
  "zlk-create-image",
  "zlk-create-video",
  "zlk-plan",
  "zlk-review",
  "zlk-uxui",
  "zlk-workflow",
];

type Registered = {
  name: string;
  description: string;
  handler: (invocation: {
    rawInput?: string;
    agent?: {
      inject?: (message: { content: Array<{ text: string }> }) => void;
      followup?: (message: { content: Array<{ text: string }> }) => void;
    };
  }) => { kind: string; text: string };
};

async function loadPlugin(pluginDir: string) {
  return import(pathToFileURL(path.join(pluginDir, "index.js")).href) as Promise<{
    inject: string[];
    apply: (ctx: {
      effect?: (fn: () => unknown, label?: string) => void;
      commands: { register: (command: Registered) => void };
    }) => void;
  }>;
}

function registerAll(plugin: Awaited<ReturnType<typeof loadPlugin>>) {
  const commands = new Map<string, Registered>();
  plugin.apply({
    effect: (fn) => {
      fn();
    },
    commands: {
      register: (command) => {
        commands.set(command.name, command);
      },
    },
  });
  return commands;
}

describe("DSH plugin /zlk-* commands", () => {
  it("registers the ten stage commands from the shared command files", async () => {
    assert.equal(
      fs.readdirSync(PLUGIN_DIR).some((file) => file.endsWith(".js")),
      false,
    );
    const checkout = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-dsh-checkout-"));
    try {
      fs.copyFileSync(HOST_MODULE, path.join(checkout, "index.js"));
      fs.cpSync(COMMANDS_DIR, path.join(checkout, "commands"), { recursive: true });
      const plugin = await loadPlugin(checkout);
      assert.deepEqual(plugin.inject, ["commands"]);
      const commands = registerAll(plugin);
      assert.deepEqual([...commands.keys()].sort(), COMMAND_NAMES);

      const analyze = commands.get("zlk-analyze");
      assert.ok(analyze);
      assert.match(analyze.description, /discovery and business analysis/);
      assert.equal(analyze.handler({ rawInput: "todo app", agent: {} }).kind, "error");

      const calls: Array<{ kind: string; text: string }> = [];
      const result = analyze.handler({
        rawInput: "  Write the product facts for a todo app  ",
        agent: {
          inject: (message) => calls.push({ kind: "inject", text: message.content[0]?.text ?? "" }),
          followup: (message) =>
            calls.push({ kind: "followup", text: message.content[0]?.text ?? "" }),
        },
      });
      assert.equal(result.kind, "success");
      assert.deepEqual(
        calls.map((call) => call.kind),
        ["inject", "followup"],
      );
      const shared = fs.readFileSync(path.join(COMMANDS_DIR, "zlk-analyze.md"), "utf8");
      assert.ok(calls[0]?.text.includes("zealakit analyze"));
      assert.ok(shared.includes(calls[0]?.text ?? ""));
      assert.equal(calls[1]?.text, "Write the product facts for a todo app");
    } finally {
      fs.rmSync(checkout, { recursive: true, force: true });
    }
  });

  it("reads staged command files copied beside the plugin module", async () => {
    const staged = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-dsh-plugin-"));
    try {
      fs.cpSync(PLUGIN_DIR, staged, { recursive: true });
      fs.copyFileSync(HOST_MODULE, path.join(staged, "index.js"));
      fs.cpSync(COMMANDS_DIR, path.join(staged, "commands"), { recursive: true });
      const plugin = await loadPlugin(staged);
      const commands = registerAll(plugin);
      assert.deepEqual([...commands.keys()].sort(), COMMAND_NAMES);
      const plan = fs.readFileSync(path.join(staged, "commands", "zlk-plan.md"), "utf8");
      const shared = fs.readFileSync(path.join(COMMANDS_DIR, "zlk-plan.md"), "utf8");
      assert.equal(plan, shared);
    } finally {
      fs.rmSync(staged, { recursive: true, force: true });
    }
  });
});
