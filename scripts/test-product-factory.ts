import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const repo = path.resolve(import.meta.dirname, "..");
const fixture = path.join(repo, "tests/fixtures/product-factory/contact-desk");
const cli = path.resolve(process.argv[2] ?? path.join(repo, "dist/index.js"));
const output = fs.mkdtempSync(path.join(process.argv[3] ?? os.tmpdir(), "zealakit-product-"));
const context = JSON.parse(fs.readFileSync(path.join(fixture, "context.json"), "utf8"));
const dependencies = process.env.ZEALAKIT_FIXTURE_NODE_MODULES;
const replayRoot = path.join(fixture, "replay");
const replayFiles = fs
  .readdirSync(replayRoot, { recursive: true, encoding: "utf8" })
  .filter((rel) => fs.statSync(path.join(replayRoot, rel)).isFile())
  .sort();
const inventories: string[][] = [];
const results = [];

function run(cwd: string, args: string[]) {
  return JSON.parse(
    execFileSync(process.execPath, [cli, ...args, "--json"], {
      cwd,
      encoding: "utf8",
      timeout: 30_000,
    }),
  );
}

for (const variant of ["contact-desk", "client-directory"]) {
  const cwd = path.join(output, variant);
  fs.mkdirSync(cwd);
  const scaffold = [
    "create",
    "contacts-demo",
    "-t",
    "vite-react",
    "--with",
    "oxc",
    "--ui",
    "none",
    "--styling",
    "none",
    "--here",
    "--no-install",
    "--no-git",
  ];
  const preview = run(cwd, [...scaffold, "--dry-run"]);
  assert.equal(preview.ok, true);
  assert.deepEqual(preview.blockers, []);
  assert.deepEqual(fs.readdirSync(cwd), []);
  assert.equal(run(cwd, [...scaffold, "-y"]).ok, true);
  inventories.push(fs.readdirSync(cwd, { recursive: true, encoding: "utf8" }).sort());

  const product = structuredClone(context);
  if (variant !== "contact-desk") {
    product.productId = variant;
    product.brand.primaryColor = "#284572";
    product.features[0].label = "Download client list";
  }
  const brief = fs.readFileSync(path.join(fixture, "brief.md"), "utf8");
  assert.ok(brief.includes(context.features[0].label));
  const productDir = path.join(cwd, "docs/product");
  fs.mkdirSync(productDir, { recursive: true });
  fs.writeFileSync(path.join(productDir, "context.json"), JSON.stringify(product, null, 2));
  for (const [source, dest] of [
    ["quickstart.md", "docs/user/export.md"],
    ["launch.html", "docs/launch/index.html"],
  ] as const) {
    const text = fs
      .readFileSync(path.join(fixture, source), "utf8")
      .replaceAll(context.features[0].label, product.features[0].label)
      .replaceAll(context.brand.primaryColor, product.brand.primaryColor);
    assert.ok(text.includes(product.features[0].label));
    assert.ok(!text.includes(product.features[1].label));
    fs.mkdirSync(path.dirname(path.join(cwd, dest)), { recursive: true });
    fs.writeFileSync(path.join(cwd, dest), text);
  }
  for (const rel of replayFiles) {
    const target = path.join(cwd, rel);
    const replay = fs
      .readFileSync(path.join(replayRoot, rel), "utf8")
      .replaceAll(context.features[0].label, product.features[0].label)
      .replaceAll(context.brand.primaryColor, product.brand.primaryColor)
      .replaceAll(
        "Contact Desk",
        variant === "client-directory" ? "Client Directory" : "Contact Desk",
      );
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, replay);
  }
  fs.rmSync(path.join(cwd, "src/app/features/auth"), { recursive: true, force: true });
  fs.rmSync(path.join(cwd, "src/app/router/auth.tsx"), { force: true });
  const csv = execFileSync(
    process.execPath,
    [
      "--import",
      path.join(repo, "node_modules/tsx/dist/loader.mjs"),
      "--input-type=module",
      "-e",
      'import {contactsCsv} from "./src/app/features/contacts/csv.ts"; process.stdout.write(contactsCsv());',
    ],
    { cwd, env: { ...process.env, TSX_TSCONFIG_PATH: path.join(cwd, "tsconfig.app.json") } },
  );
  assert.deepEqual(csv, fs.readFileSync(path.join(fixture, "contacts.csv")));
  const locale = JSON.parse(
    fs.readFileSync(path.join(cwd, "src/assets/locales/en/action.json"), "utf8"),
  );
  assert.equal(locale.EXPORT_CONTACTS, product.features[0].label);
  if (dependencies) {
    const modules = path.resolve(dependencies);
    const target = path.join(cwd, "node_modules");
    fs.mkdirSync(target);
    for (const name of fs.readdirSync(modules)) {
      const source = path.join(modules, name);
      fs.symlinkSync(source, path.join(target, name), "junction");
    }
    execFileSync("npm", ["run", "build"], { cwd, encoding: "utf8", timeout: 60_000 });
    assert.match(fs.readFileSync(path.join(cwd, "dist/index.html"), "utf8"), /assets\/[^"]+\.js/);
  }
  const init = run(cwd, ["review", "--init-artifacts", product.features[0].id]);
  assert.equal(init.ok, true);
  assert.equal(init.entries.length, 5);
  const check = spawnSync(
    process.execPath,
    [cli, "review", "--check-artifacts", "--feature", product.features[0].id, "--json"],
    { cwd, encoding: "utf8", timeout: 30_000 },
  );
  assert.equal(check.status, 3, "Missing browser captures must leave evidence incomplete.");
  const { evidence } = JSON.parse(check.stdout) as {
    evidence: { artifactId: string; checks: { status: string }[] }[];
  };
  for (const id of dependencies ? ["app", "guide", "page"] : ["guide", "page"]) {
    assert.ok(
      evidence
        .find(({ artifactId }) => artifactId === id)
        ?.checks.every(({ status }) => status === "pass"),
    );
    assert.equal(run(cwd, ["review", "--record-artifact", id]).artifact.status, "verified");
  }
  results.push({
    variant,
    cwd,
    scaffold: "passed",
    replay: "passed",
    inventory: "passed",
    csv: "passed",
    artifactEvidence: "passed-for-available-outputs",
    build: dependencies ? "passed" : "pending",
    browser: "pending",
  });
}
assert.deepEqual(inventories[0], inventories[1]);
const report = { output, cli, replayFiles, scaffoldInventoryMatch: true, results };
fs.writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
