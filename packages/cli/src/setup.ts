import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { intro, isCancel, multiselect, outro, select } from "@clack/prompts";
import { ExitCode, listLoadedSatellites } from "@zealakit/core/internal";
import type { Command } from "commander";

import { emitJson } from "./json-output.js";
import { readKitManifest } from "./manifest.js";
import { printError, printInfo } from "./output.js";
import {
  installSetupPacks,
  packsInToolsStore,
  parseSetupPackList,
  planPackSync,
  removeSetupPacks,
  SETUP_PACK_IDS,
  SETUP_PACKAGES,
  type SetupPackId,
  userToolsDir,
} from "./setup-packs.js";

export type SetupOptions = {
  dryRun?: boolean;
  yes?: boolean;
  json?: boolean;
  lang?: string;
  all?: boolean;
  packs?: string;
};

type SetupLang = "en" | "vi";

const COPY = {
  en: {
    language: "Language",
    mode: "Packs to keep",
    all: "Keep all packs",
    choose: "Add or remove packs",
    packs: "Select the packs to keep",
    installed: "Already installed",
    noneInstalled: "No packs installed yet",
    kept: "Left in place because setup did not install them",
    coding: "Coding",
    uxui: "UX/UI",
    multimedia: "Multimedia",
    "3d": "3D",
    cancelled: "Setup cancelled.",
    installing: "Updating packs",
    done: "Pack setup finished.",
    failed: "Pack setup failed.",
    needChoice: "Run zealakit setup in a terminal, or pass --all or --packs coding,uxui.",
  },
  vi: {
    language: "Ngôn ngữ",
    mode: "Pack cần giữ",
    all: "Giữ đủ pack",
    choose: "Thêm hoặc bớt pack",
    packs: "Chọn các pack cần giữ",
    installed: "Đã cài",
    noneInstalled: "Chưa cài pack nào",
    kept: "Giữ lại vì setup không cài các pack này",
    coding: "Coding",
    uxui: "UX/UI",
    multimedia: "Multimedia",
    "3d": "3D",
    cancelled: "Đã hủy setup.",
    installing: "Đang cập nhật pack",
    done: "Đã cập nhật pack.",
    failed: "Cập nhật pack thất bại.",
    needChoice: "Chạy zealakit setup trong terminal, hoặc truyền --all hay --packs coding,uxui.",
  },
} as const;

export function detectInstalledHarnesses(
  homeDir: string = process.env.HOME ?? process.env.USERPROFILE ?? os.homedir(),
): string[] {
  const detected: string[] = [];
  if (!homeDir) return detected;
  if (fs.existsSync(path.join(homeDir, ".claude"))) detected.push("claude-code");
  if (fs.existsSync(path.join(homeDir, ".gemini"))) detected.push("gemini");
  if (fs.existsSync(path.join(homeDir, ".grok"))) detected.push("grok");
  if (fs.existsSync(path.join(homeDir, ".dsh")) || fs.existsSync(path.join(homeDir, ".deepseek"))) {
    detected.push("deepseek");
  }
  return detected;
}

function parseLang(raw: string | undefined): SetupLang | { error: string } {
  if (!raw) return "en";
  if (raw === "en" || raw === "vi") return raw;
  return { error: "Unknown language. Use en or vi." };
}

function summaryPayload(options: SetupOptions) {
  const manifest = readKitManifest();
  const harnesses = detectInstalledHarnesses();
  const satellites = listLoadedSatellites({ fromMetaUrl: import.meta.url });
  return {
    ok: true,
    dryRun: options.dryRun === true,
    yes: options.yes === true,
    zealakitVersion: manifest.version,
    nodeVersion: process.version,
    detectedHarnesses: harnesses,
    satellites,
    nextSteps: [
      "zealakit --help",
      "zealakit skill install",
      ...(harnesses.includes("claude-code")
        ? ["Claude Code: /reload-plugins after plugin update"]
        : []),
    ],
  };
}

function printSummary(payload: ReturnType<typeof summaryPayload>): void {
  printInfo(`Zealakit ${payload.zealakitVersion} (Node ${payload.nodeVersion})`);
  printInfo(
    `Detected harnesses: ${payload.detectedHarnesses.length > 0 ? payload.detectedHarnesses.join(", ") : "none"}`,
  );
  for (const sat of payload.satellites) {
    printInfo(`  ${sat.packageName}: ${sat.status}`);
  }
  printInfo(`Next: ${payload.nextSteps.join(" | ")}`);
}

async function askPacks(lang: SetupLang): Promise<SetupPackId[] | null> {
  const text = COPY[lang];
  const mode = await select({
    message: text.mode,
    options: [
      { value: "all", label: text.all },
      { value: "choose", label: text.choose },
    ],
  });
  if (isCancel(mode)) return null;
  if (mode === "all") return [...SETUP_PACK_IDS];
  const installed = installedPackIds();
  printInfo(
    installed.length > 0 ? `${text.installed}: ${installed.join(", ")}` : text.noneInstalled,
  );
  const selected = await multiselect({
    message: text.packs,
    options: SETUP_PACK_IDS.map((id) => ({
      value: id,
      label: `${text[id]} (${SETUP_PACKAGES[id]})`,
    })),
    initialValues: installed,
    required: false,
  });
  if (isCancel(selected)) return null;
  return selected;
}

function installedPackIds(): SetupPackId[] {
  return listLoadedSatellites({ fromMetaUrl: import.meta.url })
    .filter((sat) => sat.status === "ready")
    .map((sat) => sat.id);
}

function finishInstall(ids: readonly SetupPackId[], options: SetupOptions, lang: SetupLang): void {
  const manifest = readKitManifest();
  const prefix = userToolsDir();
  const plan = planPackSync(ids, installedPackIds(), packsInToolsStore(prefix));
  const payloadBase = {
    ...summaryPayload(options),
    packs: ids,
    prefix,
    install: plan.add.map((id) => `${SETUP_PACKAGES[id]}@${manifest.version}`),
    remove: plan.remove.map((id) => SETUP_PACKAGES[id]),
    keptOutsideStore: plan.keptOutsideStore,
  };
  if (options.dryRun) {
    if (options.json) emitJson(payloadBase);
    else {
      printSummary(payloadBase);
      printInfo(`Would install: ${payloadBase.install.join(", ") || "none"}`);
      printInfo(`Would remove: ${payloadBase.remove.join(", ") || "none"}`);
    }
    process.exitCode = ExitCode.OK;
    return;
  }
  if (plan.add.length === 0 && plan.remove.length === 0) {
    if (options.json) emitJson({ ...payloadBase, ...summaryPayload(options) });
    else {
      printInfo(COPY[lang].done);
      if (plan.keptOutsideStore.length > 0) {
        printInfo(`${COPY[lang].kept}: ${plan.keptOutsideStore.join(", ")}`);
      }
    }
    process.exitCode = ExitCode.OK;
    return;
  }
  if (!options.json) printInfo(COPY[lang].installing);
  const installed = installSetupPacks(plan.add, manifest.version, prefix);
  if (installed.status !== 0) {
    if (options.json) {
      emitJson({ ok: false, error: "pack_install_failed", packs: ids, detail: installed.output });
    } else {
      printError(COPY[lang].failed);
      if (installed.output) printError(installed.output);
    }
    process.exitCode = ExitCode.VALIDATION;
    return;
  }
  const removed = removeSetupPacks(plan.remove, prefix);
  if (removed.status !== 0) {
    if (options.json) {
      emitJson({ ok: false, error: "pack_remove_failed", packs: ids, detail: removed.output });
    } else {
      printError(COPY[lang].failed);
      if (removed.output) printError(removed.output);
    }
    process.exitCode = ExitCode.VALIDATION;
    return;
  }
  const payload = { ...payloadBase, ...summaryPayload(options) };
  if (options.json) emitJson(payload);
  else {
    outro(COPY[lang].done);
    if (plan.keptOutsideStore.length > 0) {
      printInfo(`${COPY[lang].kept}: ${plan.keptOutsideStore.join(", ")}`);
    }
    printSummary(payload);
  }
  process.exitCode = ExitCode.OK;
}

export function registerSetupCommand(program: Command): void {
  program
    .command("setup")
    .description("Choose a language, then add or remove packs from the installed set")
    .option("--dry-run", "Show the pack add and remove plan without changing packs")
    .option("--yes", "Non-interactive summary only (never installs packs silently)")
    .option("--json", "Print machine-readable setup output")
    .option("--lang <en|vi>", "Prompt language")
    .option("--all", "Keep every pack installed")
    .option(
      "--packs <ids>",
      "Keep this comma-separated pack list, or none: coding,uxui,multimedia,3d",
    )
    .action(async (options: SetupOptions) => {
      const lang = parseLang(options.lang);
      if (typeof lang !== "string") {
        printError(lang.error);
        process.exitCode = ExitCode.USAGE;
        return;
      }
      if (options.all && options.packs) {
        printError("Use either --all or --packs.");
        process.exitCode = ExitCode.USAGE;
        return;
      }

      let selected: SetupPackId[] | undefined;
      if (options.all) selected = [...SETUP_PACK_IDS];
      else if (options.packs) {
        const parsed = parseSetupPackList(options.packs);
        if (!Array.isArray(parsed)) {
          printError(parsed.error);
          process.exitCode = ExitCode.USAGE;
          return;
        }
        selected = parsed;
      }

      const interactive =
        selected === undefined &&
        options.json !== true &&
        options.dryRun !== true &&
        options.yes !== true &&
        process.stdin.isTTY === true &&
        process.stdout.isTTY === true;

      if (interactive) {
        const askedLang = options.lang ? lang : await askLanguage();
        if (!askedLang) {
          printInfo(COPY[lang].cancelled);
          process.exitCode = ExitCode.OK;
          return;
        }
        if (options.lang) intro("zealakit setup");
        const asked = await askPacks(askedLang);
        if (!asked) {
          printInfo(COPY[askedLang].cancelled);
          process.exitCode = ExitCode.OK;
          return;
        }
        finishInstall(asked, options, askedLang);
        return;
      }

      if (selected) {
        finishInstall(selected, options, lang);
        return;
      }

      const payload = summaryPayload(options);
      if (options.json) emitJson(payload);
      else {
        printSummary(payload);
        if (options.yes !== true && options.dryRun !== true) printInfo(COPY[lang].needChoice);
      }
      process.exitCode = ExitCode.OK;
    });
}

async function askLanguage(): Promise<SetupLang | null> {
  intro("zealakit setup");
  const chosen = await select({
    message: "Language / Ngôn ngữ",
    options: [
      { value: "en", label: "English" },
      { value: "vi", label: "Tiếng Việt" },
    ],
  });
  if (isCancel(chosen)) return null;
  return chosen;
}
