import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PACKED_DOTFILES } from "@zealakit/core/internal";

/**
 * npm never packs `.gitignore`, so templates ship a `_gitignore` twin that the
 * scaffolder renames back. `add` runs on prepack, `remove` on postpack.
 */
const mode = process.argv[2];
if (mode !== "add" && mode !== "remove") {
  console.error("Usage: tsx scripts/pack-dotfiles.ts <add|remove>");
  process.exit(1);
}

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = path.join(rootDir, "templates");

function eachTemplateDir(callback: (templateDir: string) => void): void {
  for (const ecosystem of fs.readdirSync(templatesDir, { withFileTypes: true })) {
    if (!ecosystem.isDirectory()) continue;
    const ecosystemDir = path.join(templatesDir, ecosystem.name);
    for (const entry of fs.readdirSync(ecosystemDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      callback(path.join(ecosystemDir, entry.name));
    }
  }
}

eachTemplateDir((templateDir) => {
  for (const [dotfile, packedName] of Object.entries(PACKED_DOTFILES)) {
    const source = path.join(templateDir, dotfile);
    const packed = path.join(templateDir, packedName);
    if (mode === "add" && fs.existsSync(source)) {
      fs.copyFileSync(source, packed);
    }
    if (mode === "remove") {
      fs.rmSync(packed, { force: true });
    }
  }
});

// The registry needs a regular README. Keep the original link outside the
// package allowlist and restore it only if the staged copy is unchanged.
const readme = path.join(rootDir, "README.md");
const savedLink = path.join(rootDir, ".README.pack-link");
const overview = "docs/overview/overview.en-US.md";
const isOverviewLink = (file: string) =>
  fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink() &&
  fs.readlinkSync(file).split(path.sep).join("/") === overview;

if (mode === "add" && isOverviewLink(readme)) {
  if (fs.lstatSync(savedLink, { throwIfNoEntry: false })) {
    throw new Error("A previous README packing operation is still present.");
  }
  const content = fs.readFileSync(readme);
  fs.renameSync(readme, savedLink);
  try {
    fs.writeFileSync(readme, content, { flag: "wx" });
  } catch (error) {
    if (!fs.lstatSync(readme, { throwIfNoEntry: false })) fs.renameSync(savedLink, readme);
    throw error;
  }
}
if (mode === "remove" && isOverviewLink(savedLink)) {
  if (
    !fs.lstatSync(readme).isFile() ||
    !fs.readFileSync(readme).equals(fs.readFileSync(savedLink))
  ) {
    throw new Error(
      "README changed during pack. Review README.md and .README.pack-link before restoring.",
    );
  }
  fs.renameSync(savedLink, readme);
}
