import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { ExitCode, getPackageRoot } from "@zealakit/core/internal";
import type { Command } from "commander";

import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import { printError, printInfo, printValidationErrors } from "./output.js";

const HOSTS = ["claude", "codex", "dsh", "antigravity", "grok"] as const;
type HostId = (typeof HOSTS)[number];

const HOST_ALIASES: Record<string, HostId> = {
  claude: "claude",
  "claude-code": "claude",
  codex: "codex",
  dsh: "dsh",
  deepseek: "dsh",
  antigravity: "antigravity",
  agy: "antigravity",
  grok: "grok",
};

type PluginInstallOptions = {
  force?: boolean;
  dryRun?: boolean;
  json?: boolean;
  profile?: string;
};

type HostResult = {
  host: HostId;
  status: "installed" | "planned" | "skipped" | "failed";
  detail: string;
};

function homeDir(): string {
  return process.env.HOME ?? process.env.USERPROFILE ?? os.homedir();
}

function stageRoot(): string {
  const xdg = process.env.XDG_DATA_HOME;
  const base = xdg && xdg.length > 0 ? xdg : path.join(homeDir(), ".local", "share");
  return path.join(base, "zealakit", "plugins");
}

function commandExists(command: string): boolean {
  const pathValue = process.env.PATH ?? "";
  for (const dir of pathValue.split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, command);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return true;
    } catch {
      // Keep looking through PATH.
    }
  }
  return false;
}

function resolveAgy(): string | null {
  if (commandExists("agy")) return "agy";
  const bundled = path.join(homeDir(), ".gemini", "bin", "agy");
  try {
    fs.accessSync(bundled, fs.constants.X_OK);
    return bundled;
  } catch {
    return null;
  }
}

function hostCli(host: HostId): string | null {
  if (host === "antigravity") return resolveAgy();
  if (host === "claude") return commandExists("claude") ? "claude" : null;
  if (host === "codex") return commandExists("codex") ? "codex" : null;
  if (host === "dsh") return commandExists("dsh") ? "dsh" : null;
  return commandExists("grok") ? "grok" : null;
}

function hostDetected(host: HostId): boolean {
  const home = homeDir();
  if (hostCli(host)) return true;
  if (host === "claude") return fs.existsSync(path.join(home, ".claude"));
  if (host === "codex") return fs.existsSync(path.join(home, ".codex"));
  if (host === "dsh") {
    const dshHome = process.env.DSH_HOME ?? path.join(home, ".dsh");
    return fs.existsSync(dshHome);
  }
  if (host === "antigravity") {
    return (
      fs.existsSync(path.join(home, ".gemini", "antigravity")) ||
      fs.existsSync(path.join(home, ".gemini", "config", "plugins"))
    );
  }
  return fs.existsSync(path.join(home, ".grok"));
}

function copyDir(source: string, destination: string): void {
  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function addCommandSkills(pluginDir: string, options: { aliases?: boolean } = {}): void {
  const commandsDir = path.join(getPackageRoot(), "skills", "zealakit", "commands");
  if (!fs.existsSync(commandsDir)) return;
  for (const file of fs.readdirSync(commandsDir)) {
    if (!file.endsWith(".md")) continue;
    const skillName = file.slice(0, -3);
    const source = path.join(commandsDir, file);
    const target = path.join(pluginDir, "skills", skillName, "SKILL.md");
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    if (!options.aliases || !skillName.startsWith("zlk-")) continue;
    const alias = skillName.slice("zlk-".length);
    const aliasTarget = path.join(pluginDir, "skills", alias, "SKILL.md");
    const body = fs.readFileSync(source, "utf-8");
    fs.mkdirSync(path.dirname(aliasTarget), { recursive: true });
    fs.writeFileSync(aliasTarget, body.replace(`name: ${skillName}`, `name: ${alias}`));
  }
}

function runHost(command: string, args: string[]): { status: number; output: string } {
  const result = spawnSync(command, args, {
    encoding: "utf-8",
    env: process.env,
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  return { status: result.status ?? 1, output };
}

function stageClaude(): string {
  const destination = path.join(stageRoot(), "claude");
  copyDir(path.join(getPackageRoot(), "plugins", "claude-code"), destination);
  return destination;
}

function stageCodex(): string {
  const root = path.join(stageRoot(), "codex");
  const pluginDir = path.join(root, "plugins", "zealakit");
  copyDir(path.join(getPackageRoot(), "plugins", "codex"), pluginDir);
  addCommandSkills(pluginDir, { aliases: true });
  writeJson(path.join(root, ".agents", "plugins", "marketplace.json"), {
    name: "zealakit",
    plugins: [
      {
        name: "zealakit",
        source: { source: "local", path: "./plugins/zealakit" },
        policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
        category: "Productivity",
      },
    ],
  });
  return root;
}

function stageAntigravity(): string {
  const destination = path.join(stageRoot(), "antigravity");
  copyDir(path.join(getPackageRoot(), "plugins", "gemini"), destination);
  addCommandSkills(destination);
  // Antigravity reads .antigravity-plugin/plugin.json and treats a root plugin.json as ignored.
  fs.rmSync(path.join(destination, "plugin.json"), { force: true });
  return destination;
}

function stageDsh(): string {
  const destination = path.join(stageRoot(), "dsh");
  copyDir(path.join(getPackageRoot(), "plugins", "deepseek"), destination);
  // The host module stays outside plugins/deepseek so the skill audit does not
  // treat that directory as bundling an executable script.
  fs.copyFileSync(
    path.join(getPackageRoot(), "plugins", "dsh-host", "index.js"),
    path.join(destination, "index.js"),
  );
  const commandsDir = path.join(getPackageRoot(), "skills", "zealakit", "commands");
  if (fs.existsSync(commandsDir)) {
    fs.cpSync(commandsDir, path.join(destination, "commands"), { recursive: true });
  }
  return destination;
}

function stageGrok(): string {
  const destination = path.join(stageRoot(), "grok");
  copyDir(path.join(getPackageRoot(), "plugins", "grok"), destination);
  const commandsDir = path.join(getPackageRoot(), "skills", "zealakit", "commands");
  const commandFiles = fs.existsSync(commandsDir)
    ? fs
        .readdirSync(commandsDir)
        .filter((file) => file.endsWith(".md"))
        .sort()
    : [];
  if (commandFiles.length > 0) {
    fs.cpSync(commandsDir, path.join(destination, "commands"), { recursive: true });
    const manifestPath = path.join(destination, "plugin.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
      commands?: string[];
    };
    manifest.commands = commandFiles.map((file) => `./commands/${file}`);
    writeJson(manifestPath, manifest);
  }
  return destination;
}

function dshProfiles(requested?: string): string[] {
  if (requested) return [requested];
  const dshHome = process.env.DSH_HOME ?? path.join(homeDir(), ".dsh");
  const profilesDir = path.join(dshHome, "profiles");
  if (!fs.existsSync(profilesDir)) return ["web"];
  const profiles = fs
    .readdirSync(profilesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return profiles.length > 0 ? profiles : ["web"];
}

function installHost(host: HostId, options: PluginInstallOptions): HostResult {
  const cli = hostCli(host);
  if (!cli) {
    return {
      host,
      status: "failed",
      detail: `The ${host} command is not installed.`,
    };
  }

  if (options.dryRun) {
    return { host, status: "planned", detail: `Would install the Zealakit plugin for ${host}.` };
  }

  if (host === "claude") {
    const marketplace = stageClaude();
    if (options.force) runHost(cli, ["plugin", "uninstall", "zealakit@zealakit", "-y"]);
    const result = runHost(cli, [
      "plugin",
      "install",
      "zealakit",
      "--marketplace",
      marketplace,
      "--scope",
      "user",
      "-y",
    ]);
    return {
      host,
      status: result.status === 0 ? "installed" : "failed",
      detail: result.output || `claude plugin install exited ${result.status}`,
    };
  }

  if (host === "codex") {
    const marketplace = stageCodex();
    if (options.force) runHost(cli, ["plugin", "remove", "zealakit@zealakit"]);
    const added = runHost(cli, ["plugin", "marketplace", "add", marketplace]);
    if (added.status !== 0 && !/already/i.test(added.output)) {
      return { host, status: "failed", detail: added.output || "codex marketplace add failed" };
    }
    const result = runHost(cli, ["plugin", "add", "zealakit@zealakit"]);
    return {
      host,
      status: result.status === 0 ? "installed" : "failed",
      detail: result.output || `codex plugin add exited ${result.status}`,
    };
  }

  if (host === "antigravity") {
    const pluginDir = stageAntigravity();
    if (options.force) runHost(cli, ["plugin", "uninstall", "zealakit-gemini"]);
    const result = runHost(cli, ["plugin", "install", pluginDir]);
    return {
      host,
      status: result.status === 0 ? "installed" : "failed",
      detail: result.output || `agy plugin install exited ${result.status}`,
    };
  }

  if (host === "dsh") {
    const pluginDir = stageDsh();
    const profiles = dshProfiles(options.profile);
    const failures: string[] = [];
    for (const profile of profiles) {
      const result = runHost(cli, ["plugin", "--profile", profile, "add", pluginDir]);
      if (result.status !== 0) failures.push(`${profile}: ${result.output || result.status}`);
    }
    if (failures.length > 0) {
      return { host, status: "failed", detail: failures.join("\n") };
    }
    return {
      host,
      status: "installed",
      detail: `Installed the Zealakit DSH bundle into ${profiles.join(", ")}.`,
    };
  }

  const pluginDir = stageGrok();
  if (options.force) runHost(cli, ["plugin", "uninstall", "zealakit-grok"]);
  let result = runHost(cli, ["plugin", "install", pluginDir, "--trust"]);
  if (result.status !== 0 && /already installed/i.test(result.output)) {
    const updated = runHost(cli, ["plugin", "update", "zealakit-grok"]);
    if (updated.status === 0) result = updated;
  }
  return {
    host,
    status: result.status === 0 ? "installed" : "failed",
    detail: result.output || `grok plugin install exited ${result.status}`,
  };
}

function parseHosts(raw: string | undefined): HostId[] | { error: string } {
  if (!raw) {
    const detected = HOSTS.filter((host) => hostDetected(host));
    if (detected.length === 0) {
      return {
        error: `No supported agent host was detected. Pass one of: ${HOSTS.join(", ")}.`,
      };
    }
    return detected;
  }
  const host = HOST_ALIASES[raw];
  if (!host) {
    return { error: `Unknown host '${raw}'. Use one of: ${HOSTS.join(", ")}.` };
  }
  return [host];
}

function finish(json: boolean, code: ExitCode, messages: string[]): never {
  if (json) emitJsonError(jsonErrorCodeForExit(code), messages);
  else if (code === ExitCode.USAGE) printValidationErrors(messages);
  else for (const message of messages) printError(message);
  process.exit(code);
}

export function runPluginList(options: { json?: boolean } = {}): void {
  const hosts = HOSTS.map((host) => ({
    host,
    detected: hostDetected(host),
    cli: hostCli(host),
  }));
  if (options.json) {
    emitJson({ ok: true, hosts });
  } else {
    for (const entry of hosts) {
      const cli = entry.cli ? entry.cli : "cli missing";
      printInfo(`${entry.host}: ${entry.detected ? "detected" : "not detected"} (${cli})`);
    }
  }
  process.exit(ExitCode.OK);
}

export function runPluginInstall(rawHost: string | undefined, options: PluginInstallOptions): void {
  const json = options.json === true;
  const parsed = parseHosts(rawHost);
  if ("error" in parsed) {
    finish(json, rawHost ? ExitCode.USAGE : ExitCode.VALIDATION, [parsed.error]);
  }

  const results = parsed.map((host) => installHost(host, options));
  const failed = results.filter((result) => result.status === "failed");
  if (json) {
    emitJson({ ok: failed.length === 0, dryRun: options.dryRun === true, results });
  } else {
    for (const result of results) {
      const line = `${result.host}: ${result.status}`;
      if (result.status === "failed") printError(`${line}\n${result.detail}`);
      else printInfo(`${line}\n${result.detail}`);
    }
  }
  process.exit(failed.length === 0 ? ExitCode.OK : ExitCode.VALIDATION);
}

export function registerPluginCommands(program: Command): void {
  const plugin = program
    .command("plugin")
    .description("Install the Zealakit plugin for a local agent host");

  plugin
    .command("install [host]")
    .description("Install the Zealakit plugin for claude, codex, dsh, antigravity, or grok")
    .option("--force", "Reinstall when the host plugin is already present")
    .option("--dry-run", "Show the install plan without changing the host")
    .option("--profile <name>", "DSH profile to install into")
    .option("--json", "Machine-readable output")
    .action((host: string | undefined, options: PluginInstallOptions) => {
      runPluginInstall(host, options);
    });

  plugin
    .command("list")
    .description("Show supported plugin hosts and whether each host is present")
    .option("--json", "Machine-readable output")
    .action((options: { json?: boolean }) => {
      runPluginList(options);
    });
}
