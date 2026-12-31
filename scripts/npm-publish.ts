/**
 * Manual npm publish runner for Zealakit (designed for reuse across future targets).
 *
 *   pnpm npm:publish:check                        # validate, build, test, pack & inspect (no upload, no login)
 *   pnpm npm:publish:cli                          # validate & publish the root `zealakit` CLI/API package
 *   pnpm npm:publish:all                          # preflight and publish targets that are not already on the registry
 *   pnpm npm:publish:dry                          # full preflight + `pnpm publish --dry-run`, skipping versions already published
 *
 * Overrides (CLI flags or `NPM_PUBLISH_*` env vars — never hardcode secrets/tokens):
 *   --tag <tag>           / NPM_PUBLISH_TAG        dist-tag override (default: prerelease id or "latest")
 *   --registry <url>      / NPM_PUBLISH_REGISTRY   target npm registry URL (default: npm's configured registry)
 *   --access <mode>       / NPM_PUBLISH_ACCESS     "public" | "restricted" (default: publishConfig.access || "public")
 *   --target-dir <path>   / NPM_PUBLISH_TARGET_DIR publish an ad-hoc package directory relative to repo root
 *   --dry-run                                      run `pnpm publish --dry-run`
 *   --skip-checks                                  skip lint/typecheck/unit/docs checks
 *   --allow-dirty         / NPM_PUBLISH_ALLOW_DIRTY=1  allow uncommitted changes (`--no-git-checks`)
 *   --provenance | --no-provenance                 override provenance flag (default: true in CI, false locally)
 *   --otp <code>                                   npm 2FA one-time passcode
 *   -y, --yes                                      skip interactive publish confirmation
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cancel, confirm, isCancel } from "@clack/prompts";
import pc from "picocolors";

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export type PublishTargetId =
  | "sdk"
  | "pack-uxui"
  | "pack-coding"
  | "pack-multimedia"
  | "pack-3d"
  | "cli";
export type PublishCommand = "check" | "all" | PublishTargetId;
export type PublishAccess = "public" | "restricted";

export type PublishTarget = {
  id: string;
  label: string;
  dir: string;
  requiredTarballEntries: readonly string[];
  forbiddenTarballPatterns: readonly RegExp[];
};

export type PublishManifest = {
  name?: string;
  version?: string;
  private?: boolean;
  files?: string[];
  bin?: string | Record<string, string>;
  main?: string;
  exports?: unknown;
  license?: string;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  publishConfig?: {
    access?: string;
    registry?: string;
    provenance?: boolean;
  };
};

export type PublishOptions = {
  command: PublishCommand;
  dryRun: boolean;
  skipChecks: boolean;
  allowDirty: boolean;
  yes: boolean;
  provenance: boolean;
  tag?: string;
  registry?: string;
  access?: PublishAccess;
  targetDir?: string;
  otp?: string;
  help: boolean;
};

const DEFAULT_FORBIDDEN_TARBALL_PATTERNS: readonly RegExp[] = [
  /\.map$/,
  /(^|\/)README_DEV\.md$/,
  /(^|\/)node_modules\//,
  /(^|\/)\.npmrc$/,
  /(^|\/)\.env(?:\.(?!example$|sample$|template$).+)?$/,
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)\.tsbuildinfo$/,
  /(^|\/)\.godot\//,
  /(^|\/)\.perry-cache\//,
  /(^|\/)\.nuxt\//,
  /(^|\/)builds\//,
  /(^|\/)export_presets\.cfg$/,
  /^package\/(?:templates|recipes)\/.*\.(?:exe|dll|so|dylib|pck|wasm|node)$/i,
  /(^|\/)(CONTRIBUTING|SECURITY)\.md$/,
  /(^|\/)skills\/disciplines\//,
  /(^|\/)internal\/discipline-product\//,
  /(^|\/)packages\/discipline-product\//,
];

/**
 * Ordered publish targets (topological bottom-up order).
 * `packages/cli` remains private and is bundled into the root `zealakit` facade (`cli`).
 */
export const PUBLISH_TARGETS: readonly PublishTarget[] = [
  {
    id: "sdk",
    label: "@zealakit/zlk-sdk",
    dir: "packages/sdk",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/LICENSE",
      "package/NOTICE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
  {
    id: "pack-uxui",
    label: "@zealakit/zlk-pack-uxui",
    dir: "packages/pack-uxui",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/dist/cli.js",
      "package/LICENSE",
      "package/NOTICE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
  {
    id: "pack-coding",
    label: "@zealakit/zlk-pack-coding",
    dir: "packages/pack-coding",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/dist/cli.js",
      "package/templates/LICENSE",
      "package/recipes/LICENSE",
      "package/LICENSE",
      "package/NOTICE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
  {
    id: "pack-multimedia",
    label: "@zealakit/zlk-pack-multimedia",
    dir: "packages/pack-multimedia",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/dist/cli.js",
      "package/LICENSE",
      "package/NOTICE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
  {
    id: "pack-3d",
    label: "@zealakit/zlk-pack-3d",
    dir: "packages/pack-3d",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/dist/cli.js",
      "package/LICENSE",
      "package/NOTICE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
  {
    id: "cli",
    label: "Zealakit CLI & API",
    dir: ".",
    requiredTarballEntries: [
      "package/package.json",
      "package/dist/index.js",
      "package/dist/api.js",
      "package/README.md",
      "package/LICENSE",
      "package/NOTICE",
      "package/templates/LICENSE",
      "package/recipes/LICENSE",
    ],
    forbiddenTarballPatterns: DEFAULT_FORBIDDEN_TARBALL_PATTERNS,
  },
];

/** Topological bottom-up publish order for the Analytic-Core + Satellites split. */
export const SATELLITE_PUBLISH_ORDER = [
  "sdk",
  "pack-uxui",
  "pack-coding",
  "pack-multimedia",
  "pack-3d",
  "cli",
] as const;

/** Verify all packages in a multi-target publish cohort resolve to the exact same dist-tag. */
export function assertCohortDistTags(versions: readonly string[]): string {
  if (versions.length === 0) {
    throw new Error("Publish cohort must contain at least one package version.");
  }
  const tags = new Set(versions.map((v) => defaultDistTag(v)));
  if (tags.size > 1) {
    throw new Error(
      `Mixed dist-tags detected in publish cohort: ${[...tags].sort().join(", ")}. Align all versions before publishing.`,
    );
  }
  return [...tags][0]!;
}

/**
 * Assert zero raw `workspace:` specifiers remain inside a packed tarball's `package/package.json`.
 * Covers both `dependencies` and `optionalDependencies`.
 */
export function assertPackedNoWorkspaceDeps(manifest: PublishManifest, label: string): void {
  for (const field of ["dependencies", "optionalDependencies"] as const) {
    for (const [dep, range] of Object.entries(manifest[field] ?? {})) {
      if (range.startsWith("workspace:")) {
        throw new Error(
          `${label}: packed tarball still contains raw workspace specifier in ${field} "${dep}": "${range}".`,
        );
      }
    }
  }
}

export function formatHelp(): string {
  const targetList = PUBLISH_TARGETS.map((target) => target.id).join("|");
  return `Usage:
  pnpm npm:publish:check
  pnpm npm:publish:cli
  pnpm npm:publish:all
  pnpm npm:publish:dry

Or:
  tsx scripts/npm-publish.ts <check|${targetList}|all> [options]

Options:
  --tag <tag>                 Dist-tag override (env: NPM_PUBLISH_TAG; default: prerelease id or "latest")
  --registry <url>            Target npm registry URL (env: NPM_PUBLISH_REGISTRY)
  --access <public|restricted> Package access override (env: NPM_PUBLISH_ACCESS)
  --target-dir <dir>          Publish an explicit package directory (env: NPM_PUBLISH_TARGET_DIR)
  --dry-run                   Run \`pnpm publish --dry-run\` (no upload)
  --skip-checks               Skip lint/format/docs/skills/typecheck/unit checks
  --allow-dirty               Allow uncommitted changes (env: NPM_PUBLISH_ALLOW_DIRTY=1)
  --provenance / --no-provenance  Control npm provenance (default: on in CI, off locally)
  --otp <code>                npm 2FA one-time passcode
  -y, --yes                   Skip interactive confirmation prompt
  -h, --help                  Show this help message

Publishing requires \`npm login\` (or registry auth in user ~/.npmrc). Never commit tokens.`;
}

/** `1.0.0-beta.6` → `beta`; other prereleases → `next`; stable (incl. build metadata) → `latest`. */
export function defaultDistTag(version: string): string {
  const core = version.split("+", 1)[0] ?? version;
  const match = /-(alpha|beta|rc|next)\./i.exec(core);
  if (match?.[1]) return match[1].toLowerCase();
  return core.includes("-") ? "next" : "latest";
}

function parseAccess(value: string | undefined): PublishAccess | undefined {
  if (!value) return undefined;
  if (value === "public" || value === "restricted") return value;
  throw new Error(`Invalid --access value "${value}". Expected "public" or "restricted".`);
}

function normalizeRegistryUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid --registry URL "${value}".`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid --registry protocol "${parsed.protocol}". Use http:// or https://.`);
  }
  return value.replace(/\/+$/, "");
}

export function parsePublishArgs(
  argv: readonly string[],
  env: NodeJS.ProcessEnv = process.env,
): PublishOptions {
  let command: PublishCommand | undefined;
  let dryRun = false;
  let skipChecks = false;
  let allowDirty = env.NPM_PUBLISH_ALLOW_DIRTY === "1" || env.NPM_PUBLISH_ALLOW_DIRTY === "true";
  let yes = false;
  let provenance = Boolean(env.CI);
  let tag = env.NPM_PUBLISH_TAG || undefined;
  let registry = normalizeRegistryUrl(env.NPM_PUBLISH_REGISTRY || undefined);
  let access = parseAccess(env.NPM_PUBLISH_ACCESS || undefined);
  let targetDir = env.NPM_PUBLISH_TARGET_DIR || undefined;
  let otp: string | undefined;
  let help = false;

  const readValue = (flag: string, index: number): string => {
    const next = argv[index + 1];
    if (!next || next.startsWith("-")) {
      throw new Error(`${flag} requires a value.`);
    }
    return next;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--skip-checks") {
      skipChecks = true;
      continue;
    }
    if (arg === "--allow-dirty") {
      allowDirty = true;
      continue;
    }
    if (arg === "-y" || arg === "--yes") {
      yes = true;
      continue;
    }
    if (arg === "--provenance") {
      provenance = true;
      continue;
    }
    if (arg === "--no-provenance") {
      provenance = false;
      continue;
    }
    if (arg === "--tag") {
      tag = readValue(arg, i);
      i += 1;
      continue;
    }
    if (arg === "--registry") {
      registry = normalizeRegistryUrl(readValue(arg, i));
      i += 1;
      continue;
    }
    if (arg === "--access") {
      access = parseAccess(readValue(arg, i));
      i += 1;
      continue;
    }
    if (arg === "--target-dir") {
      targetDir = readValue(arg, i);
      i += 1;
      continue;
    }
    if (arg === "--otp") {
      otp = readValue(arg, i);
      i += 1;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`Unknown option "${arg}". Run with --help to see supported options.`);
    }
    if (
      !command &&
      (arg === "check" || arg === "all" || PUBLISH_TARGETS.some((target) => target.id === arg))
    ) {
      command = arg as PublishCommand;
      continue;
    }
    throw new Error(`Unknown argument "${arg}". Pass check, all, or a target id.`);
  }

  return {
    command: command ?? "check",
    dryRun,
    skipChecks,
    allowDirty,
    yes,
    provenance,
    tag,
    registry,
    access,
    targetDir,
    otp,
    help,
  };
}

export function resolvePublishTargets(options: PublishOptions): readonly PublishTarget[] {
  if (options.targetDir) {
    const resolvedDir = path.resolve(PROJECT_ROOT, options.targetDir);
    const relativeDir = path.relative(PROJECT_ROOT, resolvedDir) || ".";
    return [
      {
        id: path.basename(resolvedDir),
        label: `Custom target (${relativeDir})`,
        dir: relativeDir,
        requiredTarballEntries: ["package/package.json"],
        forbiddenTarballPatterns: [
          /(^|\/)node_modules\//,
          /(^|\/)\.npmrc$/,
          /(^|\/)\.env(?:\.(?!example$|sample$|template$).+)?$/,
        ],
      },
    ];
  }
  if (options.command === "check" || options.command === "all") {
    return PUBLISH_TARGETS;
  }
  const target = PUBLISH_TARGETS.find((item) => item.id === options.command);
  if (!target) {
    throw new Error(`Unknown publish target "${options.command}".`);
  }
  return [target];
}

export function validateManifestForPublish(
  manifest: PublishManifest,
  packageJsonPath: string,
  allowPrivate = false,
): { name: string; version: string } {
  if (!manifest.name?.trim()) {
    throw new Error(`${packageJsonPath}: missing "name".`);
  }
  if (!manifest.version || !VERSION_RE.test(manifest.version)) {
    throw new Error(`${packageJsonPath}: invalid semver "version" ("${manifest.version ?? ""}").`);
  }
  if (!allowPrivate && manifest.private === true) {
    throw new Error(`${packageJsonPath}: refusing to publish package with "private": true.`);
  }
  if (!manifest.files?.length) {
    throw new Error(`${packageJsonPath}: must define a non-empty "files" allowlist.`);
  }
  if (!manifest.license?.trim()) {
    throw new Error(`${packageJsonPath}: missing "license".`);
  }
  if (manifest.name === "zealakit" && manifest.license !== "Apache-2.0 AND MIT") {
    throw new Error(
      `${packageJsonPath}: expected "license": "Apache-2.0 AND MIT", got "${manifest.license}".`,
    );
  }
  const COHORT_RUNTIME_DEPS = new Set([
    "@zealakit/zlk-sdk",
    "@zealakit/zlk-pack-uxui",
    "@zealakit/zlk-pack-coding",
    "@zealakit/zlk-pack-multimedia",
    "@zealakit/zlk-pack-3d",
  ]);
  for (const field of ["dependencies", "optionalDependencies"] as const) {
    for (const [dep, range] of Object.entries(manifest[field] ?? {})) {
      if (range.startsWith("workspace:")) {
        const allowedCohortSpec = range === "workspace:^" && COHORT_RUNTIME_DEPS.has(dep);
        if (!allowedCohortSpec) {
          throw new Error(
            `${packageJsonPath}: ${field} entry "${dep}" uses "${range}" which cannot be published raw.`,
          );
        }
      }
    }
  }
  return { name: manifest.name, version: manifest.version };
}

export function buildPublishCommandArgs(params: {
  tag: string;
  access: PublishAccess;
  dryRun: boolean;
  allowDirty: boolean;
  provenance: boolean;
  registry?: string;
  otp?: string;
}): string[] {
  const args = [
    "publish",
    "--access",
    params.access,
    "--tag",
    params.tag,
    params.provenance ? "--provenance" : "--no-provenance",
  ];
  if (params.registry) args.push("--registry", params.registry);
  if (params.dryRun) args.push("--dry-run");
  if (params.allowDirty) args.push("--no-git-checks");
  if (params.otp) args.push("--otp", params.otp);
  return args;
}

function abort(message: string): never {
  console.error(pc.red(`✖ ${message}`));
  process.exit(1);
}

function capture(command: string, args: string[], cwd = PROJECT_ROOT) {
  const result = spawnSync(command, args, { cwd, encoding: "utf-8" });
  return {
    ok: result.status === 0,
    stdout: (result.stdout ?? "").trim(),
    stderr: (result.stderr ?? "").trim(),
  };
}

function step(label: string, command: string, args: string[], cwd = PROJECT_ROOT): void {
  console.log(pc.cyan(`\n→ ${label}`));
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) {
    abort(`${label} failed: ${result.error.message}`);
  }
  if (result.status !== 0) {
    abort(`${label} failed with exit code ${result.status ?? 1}.`);
  }
}

function inspectPackedTarball(target: PublishTarget, targetDir: string): void {
  const packDir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-npm-publish-"));
  try {
    step(`Pack ${target.label}`, "pnpm", ["pack", "--pack-destination", packDir], targetDir);
    const tarballs = fs.readdirSync(packDir).filter((file) => file.endsWith(".tgz"));
    if (tarballs.length !== 1) {
      abort(`Expected 1 packed tarball in ${packDir}, found ${tarballs.length}.`);
    }
    const tarballPath = path.join(packDir, tarballs[0]!);
    const MAX_TARBALL_BYTES = 50 * 1024 * 1024;
    const tarballSize = fs.statSync(tarballPath).size;
    if (tarballSize > MAX_TARBALL_BYTES) {
      abort(
        `${target.label}: packed tarball exceeds size ceiling (${tarballSize} > ${MAX_TARBALL_BYTES} bytes).`,
      );
    }
    const listing = capture("tar", ["-tzf", tarballPath], targetDir);
    if (!listing.ok) {
      abort(`Failed to inspect tarball ${tarballs[0]}: ${listing.stderr}`);
    }
    const verboseListing = capture("tar", ["-tvzf", tarballPath], targetDir);
    if (!verboseListing.ok) {
      abort(`Failed to inspect tarball modes for ${tarballs[0]}: ${verboseListing.stderr}`);
    }
    const symlinkLine = verboseListing.stdout.split(/\r?\n/).find((line) => line.startsWith("l"));
    if (symlinkLine) {
      abort(`${target.label}: tarball contains forbidden symlink entry "${symlinkLine}".`);
    }
    const entries = listing.stdout.split(/\r?\n/).filter(Boolean);
    for (const required of target.requiredTarballEntries) {
      if (!entries.includes(required)) {
        abort(`${target.label}: tarball missing required entry "${required}".`);
      }
    }
    for (const entry of entries) {
      const forbidden = target.forbiddenTarballPatterns.find((pattern) => pattern.test(entry));
      if (forbidden) {
        abort(`${target.label}: tarball contains forbidden entry "${entry}".`);
      }
    }
    const pkgJsonExtract = capture("tar", ["-xOf", tarballPath, "package/package.json"], targetDir);
    if (!pkgJsonExtract.ok || !pkgJsonExtract.stdout) {
      abort(`${target.label}: could not read package/package.json inside packed tarball.`);
    }
    const packedManifest = JSON.parse(pkgJsonExtract.stdout) as PublishManifest;
    assertPackedNoWorkspaceDeps(packedManifest, target.label);
    console.log(pc.green(`✔ Tarball inspection passed (${entries.length} entries).`));
  } finally {
    fs.rmSync(packDir, { recursive: true, force: true });
  }
}

export type PublishVersionRef = {
  name: string;
  version: string;
};

/** Split a publish queue into versions still missing from the registry and versions already used. */
export function partitionAlreadyPublished<T extends PublishVersionRef>(
  items: readonly T[],
  usedVersionsByName: ReadonlyMap<string, ReadonlySet<string>>,
): { pending: T[]; skipped: T[] } {
  const pending: T[] = [];
  const skipped: T[] = [];
  for (const item of items) {
    if (usedVersionsByName.get(item.name)?.has(item.version)) skipped.push(item);
    else pending.push(item);
  }
  return { pending, skipped };
}

async function fetchUsedVersions(name: string, registryBase: string): Promise<Set<string>> {
  const response = await fetch(`${registryBase}/${encodeURIComponent(name)}`);
  if (response.status === 404) return new Set();
  if (!response.ok) {
    abort(`Could not read ${name} from ${registryBase} (HTTP ${response.status}).`);
  }
  const doc = (await response.json()) as {
    versions?: Record<string, unknown>;
    time?: Record<string, unknown> & { unpublished?: { versions?: string[] } };
  };
  const timestamps = Object.keys(doc.time ?? {}).filter(
    (key) => !["created", "modified", "unpublished"].includes(key),
  );
  return new Set([
    ...Object.keys(doc.versions ?? {}),
    ...timestamps,
    ...(doc.time?.unpublished?.versions ?? []),
  ]);
}

async function main(): Promise<void> {
  const options = parsePublishArgs(process.argv.slice(2));
  if (options.help) {
    console.log(formatHelp());
    return;
  }

  const targets = resolvePublishTargets(options);
  const resolved = targets.map((target) => {
    const targetDir = path.resolve(PROJECT_ROOT, target.dir);
    const packageJsonPath = path.join(targetDir, "package.json");
    if (!fs.existsSync(packageJsonPath)) {
      abort(`package.json not found at ${packageJsonPath}.`);
    }
    const manifest = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8")) as PublishManifest;
    const { name, version } = validateManifestForPublish(
      manifest,
      packageJsonPath,
      options.command === "check",
    );
    const tag = options.tag ?? defaultDistTag(version);
    const access = options.access ?? parseAccess(manifest.publishConfig?.access) ?? "public";
    const registry = options.registry ?? normalizeRegistryUrl(manifest.publishConfig?.registry);
    return { target, targetDir, manifest, name, version, tag, access, registry };
  });

  if (resolved.length > 1) {
    assertCohortDistTags(resolved.map((item) => item.version));
  }

  if (!options.skipChecks) {
    step("Lint & format check", "pnpm", ["check"]);
    step("Exports check", "pnpm", ["check:exports"]);
    step("Skills check", "pnpm", ["check:skills"]);
    step("Docs check", "pnpm", ["docs:check"]);
    step("Typecheck", "pnpm", ["typecheck"]);
    step("Build", "pnpm", ["build"]);
    step("Tests", "pnpm", ["test"]);
    step("Pack smoke tests", "pnpm", ["test:pack"]);
    step("External consumer integration", "pnpm", ["test:integration"]);
    step("Generated Go validation", "pnpm", ["test:go"]);
    step("Generated Python validation", "pnpm", ["test:python"]);
  } else {
    step("Build", "pnpm", ["build"]);
  }

  for (const item of resolved) {
    inspectPackedTarball(item.target, item.targetDir);
  }

  if (options.command === "check") {
    for (const item of resolved) {
      console.log(
        pc.green(
          `\n✔ Pre-publish check passed for ${item.name}@${item.version} (tag: ${item.tag}, access: ${item.access}${item.registry ? `, registry: ${item.registry}` : ""}).`,
        ),
      );
    }
    return;
  }

  if (!options.allowDirty) {
    const status = capture("git", ["status", "--porcelain"]);
    if (status.ok && status.stdout) {
      abort("Working tree has uncommitted changes (pass --allow-dirty to override).");
    }
  }

  const usedVersionsByName = new Map<string, Set<string>>();
  for (const item of resolved) {
    const registryBase = item.registry ?? "https://registry.npmjs.org";
    usedVersionsByName.set(item.name, await fetchUsedVersions(item.name, registryBase));
  }
  const { pending, skipped } = partitionAlreadyPublished(resolved, usedVersionsByName);
  for (const item of skipped) {
    const registryBase = item.registry ?? "https://registry.npmjs.org";
    console.log(pc.yellow(`↷ Skip ${item.name}@${item.version} (already on ${registryBase}).`));
  }
  if (pending.length === 0) {
    console.log(
      pc.green("\n✔ Nothing left to publish; every selected version is already on the registry."),
    );
    return;
  }

  if (!options.dryRun) {
    const registries = new Set(pending.map((item) => item.registry ?? ""));
    for (const registry of registries) {
      const whoamiArgs = registry ? ["whoami", "--registry", registry] : ["whoami"];
      const whoami = capture("npm", whoamiArgs);
      if (!whoami.ok) {
        abort(
          `Not logged in to npm${registry ? ` (${registry})` : ""}. Run \`npm login${registry ? ` --registry ${registry}` : ""}\` first.`,
        );
      }
      console.log(pc.dim(`npm user${registry ? ` (${registry})` : ""}: ${whoami.stdout}`));
    }
  }

  if (!options.dryRun && !options.yes) {
    const summary = pending
      .map(
        (item) =>
          `${item.name}@${item.version} (tag: ${item.tag}${item.registry ? `, registry: ${item.registry}` : ""})`,
      )
      .join(", ");
    const answer = await confirm({ message: `Publish ${summary}?` });
    if (isCancel(answer) || !answer) {
      cancel("Publish cancelled.");
      process.exit(0);
    }
  }

  for (const item of pending) {
    const publishArgs = buildPublishCommandArgs({
      tag: item.tag,
      access: item.access,
      dryRun: options.dryRun,
      allowDirty: options.allowDirty,
      provenance: options.provenance,
      registry: item.registry,
      otp: options.otp,
    });
    step(
      options.dryRun
        ? `Publish (dry run) ${item.name}@${item.version}`
        : `Publish ${item.name}@${item.version}`,
      "pnpm",
      publishArgs,
      item.targetDir,
    );
    if (options.dryRun) {
      console.log(pc.green(`\n✔ Dry run OK for ${item.name}@${item.version} (${item.tag}).`));
    } else {
      console.log(pc.green(`\n✔ Published ${item.name}@${item.version} (${item.tag}).`));
      console.log(
        pc.dim(`  Tag the release: git tag v${item.version} && git push origin v${item.version}`),
      );
    }
  }
}

if (path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    abort(error instanceof Error ? error.message : String(error));
  });
}
