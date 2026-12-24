import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildStackPlan,
  executeStackPlan,
  PACKAGE_ROOT,
  parseStackSpec,
  readProjectManifest,
  readStackManifest,
  resolveScaffoldTargetDir,
  stackMemberDir,
} from "@zealakit/core/internal";

import { noColorEnv } from "../helpers/env.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-stack-test-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));
const schema = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, "schema", `${name}.schema.json`), "utf-8"));

describe("parseStackSpec", () => {
  it("parses members and per-member recipes", () => {
    const parsed = parseStackSpec("web=vite-react,api=hono", ["web:zustand", "api:biome"]);
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.members, [
      { name: "web", templateId: "vite-react", recipeIds: ["zustand"] },
      { name: "api", templateId: "hono", recipeIds: ["biome"] },
    ]);
  });

  it("rejects malformed, duplicate, unknown, Go (monorepo) and root-level input", () => {
    for (const [stack, recipes] of [
      ["web", []],
      ["web=next", []],
      ["web=next,web=hono", []],
      ["web=nope,api=hono", []],
      ["web=next,api=stdlib-api", []],
      ["web=next,api=hono", ["ui:mui"]],
      ["web=next,api=hono", ["root:biome"]],
      ["web=next,api=hono", ["mui"]],
    ] as Array<[string, string[]]>) {
      assert.equal(parseStackSpec(stack, recipes).ok, false, `${stack} ${recipes}`);
    }
  });

  it("allows cross-ecosystem templates in polyrepo mode", () => {
    const parsed = parseStackSpec(
      "web=next,api=gin-api,worker=python-worker",
      ["web:oxc", "api:postgres", "worker:docker-python"],
      { mode: "polyrepo" },
    );
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.members, [
      { name: "web", templateId: "next", recipeIds: ["oxc"] },
      { name: "api", templateId: "gin-api", recipeIds: ["postgres"] },
      { name: "worker", templateId: "python-worker", recipeIds: ["docker-python"] },
    ]);
  });
});

describe("stack workspace", () => {
  function build(pm: "pnpm" | "npm" = "pnpm") {
    const spec = parseStackSpec("web=vite-react,api=hono", ["web:zustand"]);
    assert.ok(spec.ok);
    return buildStackPlan("shop", spec.members, { cwd: tmp(), packageManager: pm });
  }

  it("plans every member through the normal pipeline and reports member blockers", () => {
    const plan = build();
    assert.deepEqual(plan.blockers, []);
    assert.deepEqual(
      plan.members.map((member) => member.dir),
      ["apps/web", "apps/api"],
    );
    assert.deepEqual(plan.warnings, []); // a Vite SPA does not listen on 3000

    const servers = parseStackSpec("web=next,api=hono", []);
    assert.ok(servers.ok);
    const warned = buildStackPlan("shop", servers.members, { cwd: tmp() });
    assert.ok(warned.warnings.some((warning) => /port 3000/.test(warning)));

    const bad = parseStackSpec("web=vite-react,api=hono", ["web:biome", "web:eslint"]);
    assert.ok(bad.ok);
    const blocked = buildStackPlan("shop", bad.members, { cwd: tmp() });
    assert.ok(blocked.blockers.some((blocker) => blocker.startsWith("[web]")));
  });

  it("creates apps, shared contracts and a v2 manifest; members stay v1 projects", () => {
    const plan = build();
    const target = executeStackPlan(plan, { overwrite: "refuse" });

    const manifest = readStackManifest(target);
    assert.ok(manifest?.ok);
    assert.equal(manifest.manifest.schemaVersion, 2);
    assert.deepEqual(Object.keys(manifest.manifest.stack), ["web", "api"]);
    assert.deepEqual(validateJsonSchema(manifest.manifest, schema("zealakit-stack")), []);

    assert.ok(fs.existsSync(path.join(target, "pnpm-workspace.yaml")));
    assert.ok(fs.existsSync(path.join(target, "packages/contracts/src/index.ts")));
    const webManifest = readProjectManifest(path.join(target, "apps/web"));
    assert.ok(webManifest?.ok);
    assert.equal(webManifest.manifest.template, "vite-react");
    assert.equal(stackMemberDir(target, manifest.manifest, "api"), path.join(target, "apps/api"));
    assert.equal(stackMemberDir(target, manifest.manifest, "nope"), undefined);

    assert.throws(() => executeStackPlan(plan, { overwrite: "refuse" }), /already exists/);
  });

  it("uses npm workspaces for npm/yarn/bun and pnpm-workspace.yaml for pnpm", () => {
    const npmTarget = executeStackPlan(build("npm"));
    const pkg = JSON.parse(fs.readFileSync(path.join(npmTarget, "package.json"), "utf-8"));
    assert.deepEqual(pkg.workspaces, ["apps/*", "packages/*"]);
    assert.equal(fs.existsSync(path.join(npmTarget, "pnpm-workspace.yaml")), false);
    const pnpmTarget = executeStackPlan(build("pnpm"));
    const pnpmPkg = JSON.parse(fs.readFileSync(path.join(pnpmTarget, "package.json"), "utf-8"));
    assert.equal(pnpmPkg.workspaces, undefined);
    assert.deepEqual(pnpmPkg.scripts, {
      dev: "pnpm -r --parallel --if-present run dev",
      build: "pnpm -r --if-present run build",
      typecheck: "pnpm -r --if-present run typecheck",
      lint: "pnpm -r --if-present run lint",
      test: "pnpm -r --if-present run test",
    });
    assert.equal(pkg.scripts.typecheck, "npm run typecheck --workspaces --if-present");
    assert.equal(pkg.scripts.dev, "npm run dev --workspaces --if-present");

    const rootAgents = fs.readFileSync(path.join(pnpmTarget, "AGENTS.md"), "utf-8");
    assert.match(rootAgents, /Nearest-Scope `\.agent` \/ `\.agents` Priority/);
    assert.match(rootAgents, /pnpm dev/);
    const rootReadme = fs.readFileSync(path.join(pnpmTarget, "README.md"), "utf-8");
    assert.match(rootReadme, /`dev`, `build`, `typecheck`, `lint`, `test`/);

    const nestSpec = parseStackSpec("web=vite-react,api=nest", []);
    assert.ok(nestSpec.ok);
    const nestTarget = executeStackPlan(
      buildStackPlan("shop-nest", nestSpec.members, { cwd: tmp(), packageManager: "pnpm" }),
    );
    const nestAppPkg = JSON.parse(
      fs.readFileSync(path.join(nestTarget, "apps/api/package.json"), "utf-8"),
    );
    assert.ok(typeof nestAppPkg.scripts?.dev === "string" && nestAppPkg.scripts.dev.length > 0);
  });
});

describe("zealakit create --stack (CLI)", () => {
  function run(args: string[], cwd: string) {
    const result = spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
      cwd,
      encoding: "utf-8",
      env: noColorEnv(),
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 60_000,
    });
    return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  }

  it("creates a stack, then doctor / add --app / outdated understand it", () => {
    const cwd = tmp();
    const created = run(
      ["create", "shop", "--stack", "web=vite-react,api=hono", "-w", "web:zustand", "-y", "--json"],
      cwd,
    );
    assert.equal(created.status, 0, created.stderr);
    assert.deepEqual(validateJsonSchema(JSON.parse(created.stdout), schema("stack-result")), []);

    const root = path.join(cwd, "shop");
    const doctor = JSON.parse(run(["doctor", "--json", "--cwd", root], cwd).stdout);
    assert.deepEqual(Object.keys(doctor.stack), ["web", "api"]);

    const noApp = run(["add", "vitest", "-y", "--force", "--cwd", root], cwd);
    assert.equal(noApp.status, 2);
    assert.match(noApp.stderr, /--app/);

    const added = run(["add", "vitest", "--app", "web", "-y", "--force", "--cwd", root], cwd);
    assert.equal(added.status, 0, added.stderr);
    assert.ok(fs.existsSync(path.join(root, "apps/web/vitest.config.ts")));
    assert.doesNotMatch(
      fs.readFileSync(path.join(root, "apps/api/package.json"), "utf-8"),
      /jsdom/,
    );

    const outdated = JSON.parse(run(["outdated", "--json", "--cwd", root], cwd).stdout);
    assert.equal(outdated.ok, true);
  });

  it("creates monorepo inside a dedicated <project-name>/ folder defaulting to pnpm without package-lock.json", () => {
    const cwd = tmp();
    const created = run(
      [
        "create",
        "team-todo-workspace",
        "--stack",
        "web=vite-react,api=hono",
        "-w",
        "web:oxc,api:oxc",
        "-y",
        "--json",
      ],
      cwd,
    );
    assert.equal(created.status, 0, created.stderr);
    const payload = JSON.parse(created.stdout) as {
      ok: boolean;
      outputDirectory: string;
      packageManager: string;
    };
    assert.equal(payload.ok, true);
    assert.equal(payload.packageManager, "pnpm");
    const projectDir = path.join(cwd, "team-todo-workspace");
    assert.equal(fs.realpathSync(payload.outputDirectory), fs.realpathSync(projectDir));

    // Dedicated directory contains monorepo files; outer cwd stays unpolluted.
    assert.ok(fs.existsSync(path.join(projectDir, "pnpm-workspace.yaml")));
    assert.ok(fs.existsSync(path.join(projectDir, "zealakit.json")));
    const rootManifestJson = JSON.parse(
      fs.readFileSync(path.join(projectDir, "zealakit.json"), "utf-8"),
    ) as { $schema?: string; kitVersion: string };
    // No node_modules/zealakit in fresh tmp dir -> version-pinned $schema matching kitVersion.
    assert.equal(
      rootManifestJson.$schema,
      `https://unpkg.com/zealakit@${rootManifestJson.kitVersion}/schema/zealakit-stack.schema.json`,
    );
    const webManifestJson = JSON.parse(
      fs.readFileSync(path.join(projectDir, "apps/web/zealakit.json"), "utf-8"),
    ) as { $schema?: string; kitVersion: string };
    assert.equal(
      webManifestJson.$schema,
      `https://unpkg.com/zealakit@${webManifestJson.kitVersion}/schema/zealakit.schema.json`,
    );
    assert.ok(fs.existsSync(path.join(projectDir, "apps/web/package.json")));
    assert.ok(fs.existsSync(path.join(projectDir, "apps/api/package.json")));
    assert.equal(
      fs.existsSync(path.join(projectDir, "apps/web/.agents/skills/clean-architecture")),
      false,
    );
    assert.ok(
      fs.existsSync(path.join(projectDir, "apps/api/.agents/skills/clean-architecture/SKILL.md")),
    );
    assert.ok(fs.existsSync(path.join(projectDir, "packages/contracts/src/index.ts")));
    assert.equal(fs.existsSync(path.join(projectDir, "package-lock.json")), false);
    assert.equal(fs.existsSync(path.join(projectDir, "turbo.json")), false);

    const rootAgentsMd = fs.readFileSync(path.join(projectDir, "AGENTS.md"), "utf-8");
    assert.match(rootAgentsMd, /Per-Workspace Skill Discovery/);
    assert.match(rootAgentsMd, /apps\/web.*apps\/api/);
    assert.match(rootAgentsMd, /Split boundary:/);

    assert.equal(fs.existsSync(path.join(cwd, "apps")), false);
    assert.equal(fs.existsSync(path.join(cwd, "packages")), false);
    assert.equal(fs.existsSync(path.join(cwd, "package.json")), false);
    assert.equal(fs.existsSync(path.join(cwd, "pnpm-workspace.yaml")), false);
    assert.equal(fs.existsSync(path.join(cwd, "zealakit.json")), false);
    assert.equal(fs.existsSync(path.join(cwd, "package-lock.json")), false);
  });

  it("resolves <projectName>/ from a non-empty sandbox root and requires --in-place + --force to target cwd directly", () => {
    const sandbox = tmp();
    fs.writeFileSync(path.join(sandbox, "existing-file.txt"), "keep me\n");

    assert.equal(
      resolveScaffoldTargetDir("team-todo-app", sandbox),
      path.join(sandbox, "team-todo-app"),
    );
    assert.equal(
      resolveScaffoldTargetDir("team-todo-app", path.join(sandbox, "team-todo-app")),
      path.join(sandbox, "team-todo-app"),
    );
    assert.equal(
      resolveScaffoldTargetDir("team-todo-app", sandbox, { inPlace: true }),
      path.resolve(sandbox),
    );

    // Non-empty sandbox root does NOT block creating <sandbox>/team-todo-app/.
    const created = run(
      ["create", "team-todo-app", "--stack", "web=vite-react,api=hono", "-y", "--json"],
      sandbox,
    );
    assert.equal(created.status, 0, created.stderr);
    const projectDir = path.join(sandbox, "team-todo-app");
    assert.ok(fs.existsSync(path.join(projectDir, "apps/web/package.json")));
    assert.ok(fs.existsSync(path.join(projectDir, "apps/api/package.json")));
    assert.ok(fs.existsSync(path.join(projectDir, "packages/contracts/src/index.ts")));
    assert.ok(fs.existsSync(path.join(projectDir, "pnpm-workspace.yaml")));
    assert.ok(fs.existsSync(path.join(projectDir, "zealakit.json")));
    assert.equal(fs.existsSync(path.join(sandbox, "apps")), false);
    assert.equal(fs.existsSync(path.join(sandbox, "packages")), false);
    assert.equal(fs.existsSync(path.join(sandbox, "pnpm-workspace.yaml")), false);

    // Explicit --in-place or --here on a non-empty directory refuses without --force.
    const refusedInPlace = run(
      [
        "create",
        "team-todo-app",
        "--stack",
        "web=vite-react,api=hono",
        "--in-place",
        "-y",
        "--json",
      ],
      sandbox,
    );
    assert.notEqual(refusedInPlace.status, 0);

    const refusedHere = run(
      ["create", "team-todo-app", "--stack", "web=vite-react,api=hono", "--here", "-y", "--json"],
      sandbox,
    );
    assert.notEqual(refusedHere.status, 0);

    // Running inside an already-named non-empty <sandbox>/team-todo-app/ also refuses without --force.
    const refusedNamedDir = run(
      ["create", "team-todo-app", "--stack", "web=vite-react,api=hono", "-y", "--json"],
      projectDir,
    );
    assert.notEqual(refusedNamedDir.status, 0);

    // Regression: --in-place and --here scaffold directly into an empty directory.
    const emptyInPlace = tmp();
    const okInPlace = run(
      ["create", "in-place-app", "-t", "vite-react", "--in-place", "-y", "--json"],
      emptyInPlace,
    );
    assert.equal(okInPlace.status, 0, okInPlace.stdout + okInPlace.stderr);
    assert.ok(fs.existsSync(path.join(emptyInPlace, "package.json")));
    assert.equal(fs.existsSync(path.join(emptyInPlace, "in-place-app")), false);
  });

  it("supports opt-in --turbo monorepo preset while rejecting --turbo outside monorepo mode", () => {
    const cwd = tmp();
    const created = run(
      [
        "create",
        "turbo-workspace",
        "--stack",
        "web=vite-react,api=hono",
        "--turbo",
        "-y",
        "--json",
      ],
      cwd,
    );
    assert.equal(created.status, 0, created.stderr);
    const projectDir = path.join(cwd, "turbo-workspace");
    assert.ok(fs.existsSync(path.join(projectDir, "pnpm-workspace.yaml")));
    assert.ok(fs.existsSync(path.join(projectDir, "turbo.json")));

    const turboJson = JSON.parse(fs.readFileSync(path.join(projectDir, "turbo.json"), "utf-8")) as {
      tasks: Record<string, { dependsOn?: string[]; cache?: boolean; persistent?: boolean }>;
    };
    assert.deepEqual(turboJson.tasks.build?.dependsOn, ["^build"]);
    assert.deepEqual(turboJson.tasks.typecheck?.dependsOn, ["^build"]);
    assert.deepEqual(turboJson.tasks.test?.dependsOn, ["^build"]);
    assert.equal(turboJson.tasks.dev?.cache, false);
    assert.equal(turboJson.tasks.dev?.persistent, true);

    const rootPkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
      packageManager?: string;
      scripts?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    assert.match(rootPkg.packageManager ?? "", /^pnpm@/);
    assert.equal(rootPkg.scripts?.dev, "turbo run dev");
    assert.equal(rootPkg.scripts?.build, "turbo run build");
    assert.equal(rootPkg.scripts?.typecheck, "turbo run typecheck");
    assert.equal(rootPkg.scripts?.lint, "turbo run lint");
    assert.equal(rootPkg.scripts?.test, "turbo run test");
    assert.ok(rootPkg.devDependencies?.turbo);

    const gitignore = fs.readFileSync(path.join(projectDir, ".gitignore"), "utf-8");
    assert.match(gitignore, /^\.turbo$/m);

    assert.equal(
      fs.existsSync(path.join(projectDir, "apps/web/.agents/skills/clean-architecture")),
      false,
    );
    assert.ok(
      fs.existsSync(path.join(projectDir, "apps/api/.agents/skills/clean-architecture/SKILL.md")),
    );

    // --turbo without --stack fails
    assert.notEqual(run(["create", "single-app", "--turbo", "-y"], cwd).status, 0);
    // --turbo with --mode polyrepo fails
    assert.notEqual(
      run(
        [
          "create",
          "poly-turbo",
          "--stack",
          "web=vite-react,api=hono",
          "--mode",
          "polyrepo",
          "--turbo",
          "-y",
        ],
        cwd,
      ).status,
      0,
    );
  });

  it("defaults single-project and polyrepo create to pnpm without emitting package-lock.json", () => {
    const cwd = tmp();
    const single = run(["create", "single-pnpm", "-t", "vite-react", "-y", "--json"], cwd);
    assert.equal(single.status, 0, single.stderr);
    const singlePayload = JSON.parse(single.stdout) as {
      nextSteps: string[];
    };
    assert.ok(singlePayload.nextSteps.includes("pnpm install"));
    assert.ok(singlePayload.nextSteps.includes("pnpm dev"));
    assert.equal(fs.existsSync(path.join(cwd, "single-pnpm/package-lock.json")), false);

    const poly = run(
      [
        "create",
        "poly-pnpm",
        "--stack",
        "web=vite-react,api=hono",
        "--mode",
        "polyrepo",
        "-y",
        "--json",
      ],
      cwd,
    );
    assert.equal(poly.status, 0, poly.stderr);
    const polyPayload = JSON.parse(poly.stdout) as { packageManager: string };
    assert.equal(polyPayload.packageManager, "pnpm");
    assert.equal(fs.existsSync(path.join(cwd, "poly-pnpm-web/package-lock.json")), false);
  });

  it("previews with --dry-run and needs -y otherwise", () => {
    const cwd = tmp();
    const dry = run(["create", "shop", "--stack", "web=vite-react,api=hono", "--dry-run"], cwd);
    assert.equal(dry.status, 0, dry.stderr);
    assert.match(dry.stdout, /Stack Preview/);
    assert.equal(fs.existsSync(path.join(cwd, "shop")), false);

    assert.equal(run(["create", "shop", "--stack", "web=vite-react,api=hono"], cwd).status, 2);
    assert.equal(run(["create", "shop", "--stack", "web=vite-react", "-y"], cwd).status, 3);
    assert.equal(
      run(["create", "shop", "--stack", "web=vite-react,api=hono", "-t", "next", "-y"], cwd).status,
      2,
    );
    assert.equal(run(["create", "shop", "--mode", "polyrepo", "-t", "next", "-y"], cwd).status, 2);
    assert.equal(
      run(["create", "shop", "--stack", "web=vite-react,api=hono", "--mode", "hybrid", "-y"], cwd)
        .status,
      2,
    );
  });
});

describe("zealakit create --stack --mode polyrepo", () => {
  function run(args: string[], cwd: string) {
    const result = spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
      cwd,
      encoding: "utf-8",
      env: noColorEnv(),
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 60_000,
    });
    return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  }

  it("previews cross-ecosystem polyrepo stacks with --dry-run", () => {
    const cwd = tmp();
    const dry = run(
      [
        "create",
        "shop",
        "--stack",
        "web=vite-react,api=gin-api,jobs=python-worker",
        "--mode",
        "polyrepo",
        "--dry-run",
        "--json",
      ],
      cwd,
    );
    assert.equal(dry.status, 0, dry.stderr);
    const payload = JSON.parse(dry.stdout) as {
      ok: boolean;
      mode: string;
      members: Array<{ name: string; dir: string; ecosystem: string; contractFiles: string[] }>;
      rootFiles: string[];
    };
    assert.equal(payload.ok, true);
    assert.equal(payload.mode, "polyrepo");
    assert.deepEqual(payload.rootFiles, []);
    assert.deepEqual(
      payload.members.map((m) => [m.dir, m.ecosystem]),
      [
        ["shop-web", "node"],
        ["shop-api", "go"],
        ["shop-jobs", "python"],
      ],
    );
    assert.deepEqual(payload.members[0]?.contractFiles, ["contracts/README.md"]);
    assert.deepEqual(payload.members[1]?.contractFiles, [
      "contracts/README.md",
      "contracts/openapi.yaml",
    ]);
    assert.equal(fs.existsSync(path.join(cwd, "shop-web")), false);
  });

  it("creates independent cross-ecosystem sibling repos with contracts/, topology, and git", () => {
    const cwd = tmp();
    const created = run(
      [
        "create",
        "shop",
        "--stack",
        "web=vite-react,api=fastapi-api",
        "--mode",
        "polyrepo",
        "-w",
        "web:zustand,api:sqlalchemy",
        "-y",
        "--json",
      ],
      cwd,
    );
    assert.equal(created.status, 0, created.stderr);
    const result = JSON.parse(created.stdout) as {
      ok: boolean;
      mode: string;
      stack: Record<string, { dir: string; ecosystem: string }>;
    };
    assert.equal(result.ok, true);
    assert.equal(result.mode, "polyrepo");
    assert.deepEqual(validateJsonSchema(result, schema("stack-result")), []);

    const webDir = path.join(cwd, "shop-web");
    const apiDir = path.join(cwd, "shop-api");
    assert.equal(fs.existsSync(path.join(cwd, "shop")), false);
    assert.ok(fs.existsSync(path.join(webDir, "contracts/README.md")));
    assert.equal(fs.existsSync(path.join(webDir, "contracts/openapi.yaml")), false);
    assert.ok(fs.existsSync(path.join(apiDir, "contracts/README.md")));
    assert.ok(fs.existsSync(path.join(apiDir, "contracts/openapi.yaml")));
    assert.ok(fs.existsSync(path.join(webDir, ".git")));
    assert.ok(fs.existsSync(path.join(apiDir, ".git")));
    assert.ok(fs.lstatSync(path.join(webDir, ".cursor")).isSymbolicLink());
    assert.ok(fs.lstatSync(path.join(apiDir, ".cursor")).isSymbolicLink());

    const webManifest = readProjectManifest(webDir);
    assert.ok(webManifest?.ok);
    assert.equal(webManifest.manifest.topology?.mode, "polyrepo");
    assert.equal(webManifest.manifest.topology?.group, "shop");
    assert.equal(webManifest.manifest.topology?.siblings[0]?.repo, "shop-api");
    assert.deepEqual(validateJsonSchema(webManifest.manifest, schema("zealakit")), []);

    // Each sibling works natively with standard single-project check, doctor, outdated, and add
    const checkWeb = run(["check", "--json"], webDir);
    assert.equal(checkWeb.status, 0, checkWeb.stdout || checkWeb.stderr);
    const checkApi = run(["check", "--json"], apiDir);
    assert.equal(checkApi.status, 0, checkApi.stdout || checkApi.stderr);

    const addedWeb = run(["add", "vitest", "-y", "--force", "--json"], webDir);
    assert.equal(addedWeb.status, 0, addedWeb.stdout || addedWeb.stderr);
    const webAfterAdd = readProjectManifest(webDir);
    assert.ok(webAfterAdd?.ok);
    assert.equal(webAfterAdd.manifest.topology?.group, "shop");

    const outdatedApi = JSON.parse(run(["outdated", "--json"], apiDir).stdout);
    assert.equal(outdatedApi.ok, true);
  });

  it("supports --no-git and refuses non-empty sibling directories before writing any repo", () => {
    const cwd = tmp();
    fs.mkdirSync(path.join(cwd, "app-api"));
    fs.writeFileSync(path.join(cwd, "app-api", "existing.txt"), "keep");

    const refused = run(
      ["create", "app", "--stack", "web=vite-react,api=hono", "--mode", "polyrepo", "-y"],
      cwd,
    );
    assert.equal(refused.status, 3);
    assert.equal(fs.existsSync(path.join(cwd, "app-web")), false);

    const noGit = run(
      [
        "create",
        "plain",
        "--stack",
        "web=vite-react,api=hono",
        "--mode",
        "polyrepo",
        "--no-git",
        "-y",
      ],
      cwd,
    );
    assert.equal(noGit.status, 0, noGit.stderr);
    assert.equal(fs.existsSync(path.join(cwd, "plain-web", ".git")), false);
    assert.equal(fs.existsSync(path.join(cwd, "plain-api", ".git")), false);
  });
});
