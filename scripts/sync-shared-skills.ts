import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Canonical shared skills live in `recipes/_shared/<skill>/`; every target
 * ships a byte-identical copy so the packed tarball needs no extra lookup and
 * generated projects own their skills. The kit repository also keeps copies
 * under `.agents/skills/<skill>/` (preserving repo-owned files like
 * `profile.json`).
 *
 *   pnpm sync:skills           copy `_shared/<skill>` → each target
 *   pnpm sync:skills --check   fail when any committed copy drifted
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CLIENT_TEMPLATE_DIRS = new Set([
  "templates/node/astro-react-client",
  "templates/node/react-native",
  "templates/node/vite-react",
  "templates/node/vite-svelte",
  "templates/node/vite-vue",
]);

const GAME_TEMPLATE_DIRS = new Set(["templates/game/godot", "templates/game/bloom"]);

const TEMPLATE_DIRS = [
  "templates/go/gin-api",
  "templates/go/stdlib-api",
  "templates/go/stdlib-worker",
  "templates/game/godot",
  "templates/game/bloom",
  "templates/node/astro-react-client",
  "templates/node/astro-react-hybrid",
  "templates/node/hono",
  "templates/node/nest",
  "templates/node/next",
  "templates/node/nuxt",
  "templates/node/react-native",
  "templates/node/vite-react",
  "templates/node/vite-svelte",
  "templates/node/vite-vue",
  "templates/python/fastapi-api",
  "templates/python/worker",
  "templates/python/analytics",
  "templates/python/ai-rag",
  "templates/python/ai-agent",
  "templates/python/ml-inference",
  "templates/rust/file-io",
  "templates/rust/cli-worker",
  "templates/rust/axum-api",
  "templates/rust/actix-api",
  "templates/rust/wasm-core",
  "templates/rust/tauri-app",
  "templates/rust/gpui-app",
  "templates/rust/embedded-mcu",
  "templates/rust/esp-app",
  "templates/rust/edge-linux",
] as const;

const BACKEND_AND_HYBRID_TEMPLATE_DIRS = TEMPLATE_DIRS.filter(
  (rel) => !CLIENT_TEMPLATE_DIRS.has(rel) && !GAME_TEMPLATE_DIRS.has(rel),
);

const GAME_TEMPLATE_DIR_LIST = TEMPLATE_DIRS.filter((rel) => GAME_TEMPLATE_DIRS.has(rel));

type Target = {
  /** Directory that owns the skill folder. */
  dir: string;
  /** Skill folder relative to `dir`. */
  skillPath: string;
  /** Files owned by the target (not copied from `_shared`). */
  preserve: string[];
};

type SharedSkillGroup = {
  name: string;
  source: string;
  targets: Target[];
};

function recipeSkillTargets(skillName: string, recipeDirs: readonly string[]): Target[] {
  return recipeDirs.map((rel) => ({
    dir: path.join(ROOT, rel),
    skillPath: `.agents/skills/${skillName}`,
    preserve: [],
  }));
}

const ROOT_SQL_RECIPE_DIRS = [
  "recipes/node/drizzle-orm",
  "recipes/node/prisma",
  "recipes/node/type-orm",
  "recipes/node/mikro-orm",
  "recipes/go/postgres",
  "recipes/go/mysql",
  "recipes/python/sqlalchemy",
  "recipes/python/postgres-python",
  "recipes/rust/sqlx",
  "recipes/rust/sea-orm",
] as const;

function templateSkillTargets(
  skillName: string,
  dirs: readonly string[] = TEMPLATE_DIRS,
): Target[] {
  return [
    { dir: ROOT, skillPath: `.agents/skills/${skillName}`, preserve: [] },
    ...dirs.map((rel) => ({
      dir: path.join(ROOT, rel),
      skillPath: `.agents/skills/${skillName}`,
      preserve: [],
    })),
  ];
}

const GROUPS: SharedSkillGroup[] = [
  {
    name: "repo-docs",
    source: path.join(ROOT, "recipes/_shared/repo-docs"),
    targets: [
      { dir: ROOT, skillPath: ".agents/skills/repo-docs", preserve: ["profile.json"] },
      {
        dir: path.join(ROOT, "recipes/node/docs"),
        skillPath: ".agents/skills/repo-docs",
        preserve: [],
      },
      {
        dir: path.join(ROOT, "recipes/go/docs-go"),
        skillPath: ".agents/skills/repo-docs",
        preserve: [],
      },
      {
        dir: path.join(ROOT, "recipes/python/docs-python"),
        skillPath: ".agents/skills/repo-docs",
        preserve: [],
      },
    ],
  },
  {
    name: "solid",
    source: path.join(ROOT, "recipes/_shared/solid"),
    targets: templateSkillTargets("solid"),
  },
  {
    name: "clean-architecture",
    source: path.join(ROOT, "recipes/_shared/clean-architecture"),
    targets: templateSkillTargets("clean-architecture", BACKEND_AND_HYBRID_TEMPLATE_DIRS),
  },
  {
    name: "game-architecture",
    source: path.join(ROOT, "recipes/_shared/game-architecture"),
    targets: GAME_TEMPLATE_DIR_LIST.map((rel) => ({
      dir: path.join(ROOT, rel),
      skillPath: ".agents/skills/game-architecture",
      preserve: [],
    })),
  },
  {
    name: "sql-schema",
    source: path.join(ROOT, "recipes/_shared/sql-schema"),
    targets: recipeSkillTargets("sql-schema", ROOT_SQL_RECIPE_DIRS),
  },
  {
    name: "discipline-product-ba",
    source: path.join(ROOT, "internal/discipline-product/skills/ba"),
    targets: [{ dir: ROOT, skillPath: "skills/disciplines/product/ba", preserve: [] }],
  },
  {
    name: "discipline-product-uxui",
    source: path.join(ROOT, "internal/discipline-product/skills/uxui"),
    targets: [{ dir: ROOT, skillPath: "skills/disciplines/product/uxui", preserve: [] }],
  },
  {
    name: "plugin-claude-commands",
    source: path.join(ROOT, "skills/zealakit/commands"),
    targets: [{ dir: ROOT, skillPath: "plugins/claude-code/commands", preserve: [] }],
  },
];

const IGNORED = new Set([".DS_Store"]);

function listFiles(dir: string, base = dir, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listFiles(full, base, out);
    } else {
      out.push(path.relative(base, full));
    }
  }
  return out.sort();
}

function readOrUndefined(file: string): Buffer | undefined {
  return fs.existsSync(file) ? fs.readFileSync(file) : undefined;
}

// Claude exposes both /zealakit:zlk-analyze and /zealakit:analyze.
function claudeAliases(group: SharedSkillGroup): Map<string, Buffer> {
  const aliases = new Map<string, Buffer>();
  if (group.name !== "plugin-claude-commands") return aliases;
  for (const file of listFiles(group.source)) {
    if (!/^zlk-[\w-]+\.md$/.test(file)) continue;
    const source = fs.readFileSync(path.join(group.source, file), "utf8");
    aliases.set(file.slice(4), Buffer.from(source.replace(/^name: zlk-/m, "name: ")));
  }
  return aliases;
}

function checkTarget(group: SharedSkillGroup, target: Target): string[] {
  const destination = path.join(target.dir, target.skillPath);
  const sourceLabel = path.relative(ROOT, group.source);
  const preserved = new Set(target.preserve);
  const problems: string[] = [];
  const aliases = claudeAliases(group);
  const expected = [...listFiles(group.source), ...aliases.keys()].filter(
    (relative) => !preserved.has(relative),
  );
  const actual = listFiles(destination).filter((relative) => !preserved.has(relative));

  for (const relative of expected) {
    const want = aliases.get(relative) ?? readOrUndefined(path.join(group.source, relative));
    const got = readOrUndefined(path.join(destination, relative));
    if (!got) {
      problems.push(`${relative}: missing`);
    } else if (want && !want.equals(got)) {
      problems.push(`${relative}: differs from ${sourceLabel}`);
    }
  }
  for (const relative of actual) {
    if (!expected.includes(relative)) {
      problems.push(`${relative}: not in ${sourceLabel}`);
    }
  }
  for (const relative of preserved) {
    if (!fs.existsSync(path.join(destination, relative))) {
      problems.push(`${relative}: missing (owned by this target)`);
    }
  }
  return problems;
}

function copyTarget(group: SharedSkillGroup, target: Target): void {
  const destination = path.join(target.dir, target.skillPath);
  const kept = claudeAliases(group);
  for (const relative of target.preserve) {
    const file = path.join(destination, relative);
    if (fs.existsSync(file)) kept.set(relative, fs.readFileSync(file));
  }
  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(group.source, destination, {
    recursive: true,
    filter: (src) => !IGNORED.has(path.basename(src)),
  });
  for (const [relative, content] of kept) {
    fs.writeFileSync(path.join(destination, relative), content);
  }
}

const check = process.argv.includes("--check");
let failed = false;

for (const group of GROUPS) {
  for (const target of group.targets) {
    const label =
      target.dir === ROOT ? target.skillPath : `${path.relative(ROOT, target.dir)} (${group.name})`;
    if (check) {
      const problems = checkTarget(group, target);
      if (problems.length > 0) {
        failed = true;
        console.error(`✖ ${label}: ${problems.length} drifted file(s)`);
        for (const problem of problems) console.error(`  - ${problem}`);
      } else {
        console.log(`✔ ${label}`);
      }
    } else {
      copyTarget(group, target);
      console.log(`→ ${label}`);
    }
  }
}

if (check) {
  if (failed) {
    console.error("\nRun `pnpm sync:skills` and commit the result.");
    process.exit(1);
  }
  console.log("Shared skill copies are in sync.");
}
