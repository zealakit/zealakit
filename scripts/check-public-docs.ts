import fs from "node:fs";
import path from "node:path";

import profile from "../.agents/skills/repo-docs/profile.json";
import { version } from "../package.json";

const root = path.resolve(import.meta.dirname, "..");
const errors: string[] = [];
const readme = path.join(root, "README.md");
const overview = "docs/overview/overview.en-US.md";
if (
  !fs.lstatSync(readme, { throwIfNoEntry: false })?.isSymbolicLink() ||
  fs.readlinkSync(readme).split(path.sep).join("/") !== overview
) {
  errors.push("README.md must be a relative symlink to " + overview);
}
const pages = new Set(["docs/guide/README.md", overview]);
const groups = new Set<string>();
for (const dir of [
  "docs/guide",
  "docs/overview",
  "docs/prompt-templates",
  "docs/brd",
  "docs/spec",
]) {
  for (const name of fs.readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" })) {
    if (!name.endsWith(".md")) continue;
    const file = path.posix.join(dir, name.split(path.sep).join("/"));
    pages.add(file);
    const group = file.replace(/\.[a-z]{2}-[A-Z]{2}\.md$/, "");
    if (group !== file) groups.add(group);
  }
}

const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");
function examples(text: string) {
  return [...text.matchAll(/^```(?:bash|sh|ts|json|text)\s*\n([\s\S]*?)^```/gm)]
    .map(([, block]) => block?.replace(/\s+# .*$/gm, "").trim())
    .join("\n");
}

for (const group of groups) {
  const base = group + ".en-US.md";
  for (const locale of profile.languages) {
    const file = group + "." + locale + ".md";
    if (!pages.has(file)) errors.push(file + " is missing");
    else if (pages.has(base) && examples(read(file)) !== examples(read(base))) {
      errors.push(file + " examples differ from " + base);
    }
  }
}

for (const file of pages) {
  if (!fs.existsSync(path.join(root, file))) {
    errors.push(file + " is missing");
    continue;
  }
  const text = read(file);
  const prose = text.replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");
  for (const [, target] of prose.matchAll(/\]\(([^\s)#?]+)/g)) {
    if (!target) continue;
    const local = target.startsWith(profile.absoluteBase + "/");
    if (!local && /^(?:[a-z]+:|\/\/)/i.test(target)) continue;
    const dest = local
      ? path.join(root, target.slice(profile.absoluteBase.length))
      : path.resolve(root, path.dirname(file), target);
    if (path.relative(root, dest).startsWith("..") || !fs.existsSync(dest))
      errors.push(file + " broken link " + target);
  }
  if (
    /\/(overview|cli-reference|stability|brd|spec)\./.test(file) &&
    !text.includes("`" + version + "`") &&
    !text.includes("`v" + version + "`")
  ) {
    errors.push(file + " missing version " + version);
  }
  if (file.includes("/overview/")) {
    const header = text.split(/^## /m, 1)[0] ?? "";
    for (const locale of profile.languages) {
      const url = profile.absoluteBase + "/docs/overview/overview." + locale + ".md";
      if (!header.includes("](" + url + ")"))
        errors.push(file + " missing language link " + locale);
    }
    for (const command of [
      "zealakit --version",
      "zealakit setup",
      "pnpm --version",
      "./my-app with pnpm",
      "zealakit create my-app -t vite-react --dry-run",
      "pnpm install\nzealakit check\npnpm dev",
      "cd my-app\npnpm install\npnpm dev",
    ]) {
      if (!text.includes(command)) errors.push(file + " missing " + command);
    }
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Checked " + pages.size + " public pages across " + profile.languages.length + " locales.",
  );
