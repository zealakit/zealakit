import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const appJson = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));
if (!appJson?.expo?.name || !appJson?.expo?.slug) {
  throw new Error("app.json must define expo.name and expo.slug");
}

for (const file of ["babel.config.js", "metro.config.js", "index.ts", "src/app/index.tsx"]) {
  if (!fs.existsSync(path.join(root, file))) {
    throw new Error(`Missing required Expo entry/config file: ${file}`);
  }
}

console.log("Expo config and entry layout verified.");
