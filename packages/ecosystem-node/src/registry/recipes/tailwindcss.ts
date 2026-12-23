import fs from "node:fs";
import path from "node:path";

import { renderTailwindThemeTokens } from "../../zealakit-headless-ui/styles/tokens.js";
import { defineRecipe } from "./define.js";

const VITE_CONFIG_FILES = [
  "vite.config.ts",
  "vite.config.js",
  "vite.config.mts",
  "vite.config.cts",
] as const;

const CSS_CANDIDATES = [
  "src/app/globals.css",
  "app/globals.css",
  "src/styles/globals.css",
  "src/styles/global.css",
  "app/assets/css/main.css",
  "src/lib/styles/index.css",
  "src/index.css",
] as const;

const NEXT_CONFIG_FILES = ["next.config.ts", "next.config.mjs", "next.config.js"] as const;
const ASTRO_CONFIG_FILES = ["astro.config.mjs", "astro.config.ts", "astro.config.js"] as const;

function wireTailwindViteConfig(raw: string): string {
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  let next = raw;

  if (!/["']@tailwindcss\/vite["']/.test(next)) {
    const importLine = 'import tailwindcss from "@tailwindcss/vite";';
    const importMatches = [...next.matchAll(/^[ \t]*import\b[^\n]*$/gm)];
    const lastImport = importMatches.at(-1);
    if (lastImport && lastImport.index !== undefined) {
      const insertAt = lastImport.index + lastImport[0].length;
      next = `${next.slice(0, insertAt)}${eol}${importLine}${next.slice(insertAt)}`;
    } else {
      next = `${importLine}${eol}${next}`;
    }
  }

  if (!/\btailwindcss\s*\(/.test(next)) {
    next = next.replace(/plugins\s*:\s*\[([^\]]*)\]/, (_match, inner: string) => {
      const trimmed = inner.trim();
      if (!trimmed) {
        return "plugins: [tailwindcss()]";
      }
      if (trimmed.endsWith(",")) {
        return `plugins: [${inner} tailwindcss()]`;
      }
      return `plugins: [${inner}, tailwindcss()]`;
    });
  }

  return next;
}

function wireNextPostcssConfig(targetDir: string): void {
  if (!NEXT_CONFIG_FILES.some((file) => fs.existsSync(path.join(targetDir, file)))) return;
  for (const file of ["postcss.config.mjs", "postcss.config.js", "postcss.config.cjs"] as const) {
    const full = path.join(targetDir, file);
    if (!fs.existsSync(full)) continue;
    const raw = fs.readFileSync(full, "utf-8");
    if (raw.includes("@tailwindcss/postcss")) return;
    if (/plugins\s*:\s*\{/.test(raw)) {
      const next = raw.replace(/plugins\s*:\s*\{/, 'plugins: {\n    "@tailwindcss/postcss": {},');
      fs.writeFileSync(full, next, "utf-8");
    }
    return;
  }
  fs.writeFileSync(
    path.join(targetDir, "postcss.config.mjs"),
    `const config = {\n  plugins: {\n    "@tailwindcss/postcss": {},\n  },\n};\n\nexport default config;\n`,
    "utf-8",
  );
}

function wireAstroTailwindConfig(targetDir: string): void {
  for (const file of ASTRO_CONFIG_FILES) {
    const configPath = path.join(targetDir, file);
    if (!fs.existsSync(configPath)) continue;
    const raw = fs.readFileSync(configPath, "utf-8");
    if (/["']@tailwindcss\/vite["']/.test(raw)) return;
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";
    let next = raw;
    const importLine = 'import tailwindcss from "@tailwindcss/vite";';
    const importMatches = [...next.matchAll(/^[ \t]*import\b[^\n]*$/gm)];
    const lastImport = importMatches.at(-1);
    if (lastImport && lastImport.index !== undefined) {
      const insertAt = lastImport.index + lastImport[0].length;
      next = `${next.slice(0, insertAt)}${eol}${importLine}${next.slice(insertAt)}`;
    } else {
      next = `${importLine}${eol}${next}`;
    }
    if (/plugins\s*:\s*\[([^\]]*)\]/.test(next)) {
      next = next.replace(/plugins\s*:\s*\[([^\]]*)\]/, (_m, inner: string) =>
        inner.trim() ? `plugins: [${inner}, tailwindcss()]` : "plugins: [tailwindcss()]",
      );
    } else if (/defineConfig\s*\(\s*\{/.test(next)) {
      next = next.replace(
        /defineConfig\s*\(\s*\{/,
        `defineConfig({${eol}  vite: { plugins: [tailwindcss()] },`,
      );
    }
    if (next !== raw) {
      fs.writeFileSync(configPath, next, "utf-8");
    }
    return;
  }
}

function ensureTailwindCssImport(targetDir: string): void {
  const themeTokens = renderTailwindThemeTokens();
  for (const rel of CSS_CANDIDATES) {
    const cssPath = path.join(targetDir, rel);
    if (!fs.existsSync(cssPath)) continue;
    const raw = fs.readFileSync(cssPath, "utf-8");
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";
    let next = raw;
    if (!/['"]tailwindcss['"]/.test(next)) {
      const trimmed = next.trimStart();
      next = trimmed
        ? `@import "tailwindcss";${eol}${eol}${trimmed}`
        : `@import "tailwindcss";${eol}`;
    }
    if (!next.includes("@theme") && !next.includes("--radius-md")) {
      const sep = next.endsWith("\n") ? eol : `${eol}${eol}`;
      next = `${next}${sep}${themeTokens}`;
    }
    if (next !== raw) {
      fs.writeFileSync(cssPath, next, "utf-8");
    }
    return;
  }

  for (const appDir of ["src/app", "app"] as const) {
    const layoutPath = path.join(targetDir, appDir, "layout.tsx");
    if (!fs.existsSync(layoutPath)) continue;
    const cssPath = path.join(targetDir, appDir, "globals.css");
    fs.writeFileSync(cssPath, `@import "tailwindcss";\n\n${themeTokens}`, "utf-8");
    const layoutRaw = fs.readFileSync(layoutPath, "utf-8");
    if (!layoutRaw.includes("./globals.css")) {
      fs.writeFileSync(layoutPath, `import "./globals.css";\n${layoutRaw}`, "utf-8");
    }
    return;
  }
}

export default defineRecipe({
  id: "tailwindcss",
  name: "Tailwind CSS",
  hint: "Utility-first CSS framework",
  category: "css",
  supportedScopes: ["client", "hybrid"],
  exclusive: true,
  packages: {
    "tailwind-merge": "^3.7.3",
  },
  devDependencies: {
    tailwindcss: "^4.3.5",
  },
  overlayDevDependencies: {
    "vite-react": { "@tailwindcss/vite": "^4.3.5" },
    "vite-vue": { "@tailwindcss/vite": "^4.3.5" },
    "vite-svelte": { "@tailwindcss/vite": "^4.3.5" },
    nuxt: { "@tailwindcss/vite": "^4.3.5" },
    "astro-react-client": { "@tailwindcss/vite": "^4.3.5" },
    "astro-react-hybrid": { "@tailwindcss/vite": "^4.3.5" },
    next: { "@tailwindcss/postcss": "^4.3.5", postcss: "^8.5.35" },
  },
  finalize(targetDir) {
    for (const file of VITE_CONFIG_FILES) {
      const configPath = path.join(targetDir, file);
      if (!fs.existsSync(configPath)) continue;
      const raw = fs.readFileSync(configPath, "utf-8");
      const next = wireTailwindViteConfig(raw);
      if (next !== raw) {
        fs.writeFileSync(configPath, next, "utf-8");
      }
      break;
    }
    wireNextPostcssConfig(targetDir);
    wireAstroTailwindConfig(targetDir);
    ensureTailwindCssImport(targetDir);
  },
});
