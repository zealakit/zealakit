/**
 * Host plugin for the Zealakit DSH bundle.
 * Registers the shared /zlk-* stage commands on the DSH command registry.
 */

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export const name = "zealakit";

export const inject = ["commands"];

/**
 * Directory that holds the stage command files for this install.
 * A staged plugin carries `commands/`. The checkout host module can also read the shared files.
 * @returns absolute directory of `zlk-*.md` command files.
 */
function commandsDir() {
  const local = path.join(root, "commands");
  if (fs.existsSync(local)) return local;
  const shared = path.join(root, "..", "..", "skills", "zealakit", "commands");
  if (fs.existsSync(shared)) return shared;
  throw new Error("Zealakit DSH plugin is missing its /zlk-* command files.");
}

/**
 * Read the command name, description, and instruction body from one markdown file.
 * @param file - command markdown path.
 * @returns the parsed command fields.
 */
function readCommand(file) {
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const match = /^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n+([\s\S]*?)\s*$/.exec(text);
  if (!match) throw new Error(`Zealakit DSH command file is missing frontmatter: ${file}`);
  return {
    name: match[1].trim(),
    description: match[2].trim(),
    body: match[3].trim(),
  };
}

/**
 * Load the ten stage commands shipped with this plugin.
 * @returns command records in file order.
 */
function loadCommands() {
  const dir = commandsDir();
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.startsWith("zlk-") && file.endsWith(".md"))
    .sort();
  if (files.length === 0) throw new Error("Zealakit DSH plugin found no /zlk-* command files.");
  return files.map((file) => readCommand(path.join(dir, file)));
}

/**
 * Start one model turn with the stage instructions and the text typed after the command.
 * @param command - parsed stage command.
 * @param invocation - DSH command invocation.
 * @returns a success acknowledgement or an error when no session can receive the turn.
 */
function runCommand(command, invocation) {
  const agent = invocation.agent;
  if (typeof agent?.followup !== "function") {
    return {
      kind: "error",
      text: `${command.name} needs a live session.`,
    };
  }
  const input = String(invocation.rawInput ?? "").trim();
  const visible = input.length > 0 ? input : `Run /${command.name}.`;
  if (typeof agent.inject === "function") {
    agent.inject({
      id: randomUUID(),
      role: "user",
      source: { kind: "skill-invocation", name: command.name, form: "instructions" },
      content: [{ type: "text", text: command.body }],
    });
    agent.followup({
      id: randomUUID(),
      role: "user",
      source: { kind: "user" },
      content: [{ type: "text", text: visible }],
    });
  } else {
    agent.followup({
      id: randomUUID(),
      role: "user",
      source: { kind: "user" },
      content: [
        { type: "text", text: input.length > 0 ? `${command.body}\n\n${input}` : command.body },
      ],
    });
  }
  return {
    kind: "success",
    text: `${command.name} started.`,
  };
}

/**
 * Register every /zlk-* command on this plugin's context.
 * @param ctx - plugin context carrying `commands`.
 */
export function apply(ctx) {
  for (const command of loadCommands()) {
    const definition = {
      name: command.name,
      description: command.description,
      input: { hint: "[request]" },
      handler: (invocation) => runCommand(command, invocation),
    };
    if (typeof ctx.effect === "function") {
      ctx.effect(() => ctx.commands.register(definition), `zealakit: /${command.name}`);
    } else {
      ctx.commands.register(definition);
    }
  }
}
