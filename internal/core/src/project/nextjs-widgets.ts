import fs from "node:fs";
import path from "node:path";

import { lstatOrUndefined, type StructureDiagnostic } from "./check-types.js";

/** Audit Next.js App Router widget folders under `<srcDir>/app/`. */
export function analyzeNextjsWidgets(
  root: string,
  srcDir: string,
  diagnostics: StructureDiagnostic[],
): void {
  const nextAppRoot = path.join(root, srcDir, "app");
  const auditWidgetContainer = (containerAbs: string, containerRel: string): void => {
    let topEntries: fs.Dirent[];
    try {
      topEntries = fs.readdirSync(containerAbs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of topEntries) {
      if (entry.isFile() && /\.[mc]?[jt]sx?$/.test(entry.name)) {
        const fileRel = `${containerRel}/${entry.name}`;
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-stray-widget-file",
          path: fileRel,
          message: `Stray file '${fileRel}' directly inside '${containerRel}/' violates the widget folder contract.`,
          fixHint: `Move '${entry.name}' into a widget folder '${containerRel}/<widget-name>/' with 'template.tsx' + 'server.tsx'/'client.tsx', or group it inside its parent section folder.`,
          autoFixable: false,
        });
      }
    }

    const visitWidgetDir = (dirAbs: string, dirRel: string, depth: number, maxDepth = 2): void => {
      if (depth > maxDepth) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-deep-widget-nesting",
          path: dirRel,
          message: `Widget nesting '${dirRel}/' exceeds the ${maxDepth}-level maximum under '${containerRel}/'.`,
          fixHint: `Flatten '${dirRel}/' to at most ${maxDepth} levels under '${containerRel}/' (or promote shared widgets to '${srcDir}/app/_views/shared/').`,
          autoFixable: false,
        });
        return;
      }
      if (
        path.basename(containerAbs) === "_views" &&
        depth === 2 &&
        path.basename(dirAbs) === "_handlers"
      ) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-group-level-handlers",
          path: dirRel,
          message: `Group-level '${dirRel}/' should be scoped inside each page view.`,
          fixHint: `Move '${dirRel}/' into '${path.posix.dirname(dirRel)}/<page>/_handlers/'.`,
          autoFixable: false,
        });
      }
      const hasTemplate = Boolean(lstatOrUndefined(path.join(dirAbs, "template.tsx"))?.isFile());
      const hasServer = Boolean(lstatOrUndefined(path.join(dirAbs, "server.tsx"))?.isFile());
      const hasClient = Boolean(lstatOrUndefined(path.join(dirAbs, "client.tsx"))?.isFile());
      if ((hasServer || hasClient) && !hasTemplate) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "incomplete-widget-folder",
          path: dirRel,
          message: `Widget folder '${dirRel}/' has 'server.tsx'/'client.tsx' without 'template.tsx'.`,
          fixHint: `Extract the presentational JSX into '${dirRel}/template.tsx' and have 'server.tsx'/'client.tsx' wrap it.`,
          autoFixable: false,
        });
      } else if (hasTemplate && !hasServer && !hasClient) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "incomplete-widget-folder",
          path: dirRel,
          message: `Widget folder '${dirRel}/' has 'template.tsx' without 'server.tsx' or 'client.tsx'.`,
          fixHint: `Add '${dirRel}/server.tsx' or '${dirRel}/client.tsx' exporting the widget around 'template.tsx'.`,
          autoFixable: false,
        });
      }

      let subEntries: fs.Dirent[];
      try {
        subEntries = fs.readdirSync(dirAbs, { withFileTypes: true });
      } catch {
        return;
      }
      if (
        path.basename(containerAbs) === "_views" &&
        depth === 1 &&
        path.basename(dirAbs) === "shared"
      ) {
        for (const sub of subEntries) {
          if (sub.isFile() && /\.[mc]?[jt]sx?$/.test(sub.name)) {
            const fileRel = `${dirRel}/${sub.name}`;
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-stray-widget-file",
              path: fileRel,
              message: `Stray file '${fileRel}' directly inside '${dirRel}/' violates the widget folder contract.`,
              fixHint: `Move '${sub.name}' into a widget folder '${dirRel}/<widget-name>/' with 'template.tsx' + 'server.tsx'/'client.tsx'.`,
              autoFixable: false,
            });
          }
        }
      }
      for (const sub of subEntries) {
        if (sub.isDirectory() && !sub.name.startsWith(".")) {
          visitWidgetDir(path.join(dirAbs, sub.name), `${dirRel}/${sub.name}`, depth + 1, maxDepth);
        }
      }
    };

    const maxDepth = path.basename(containerAbs) === "_views" ? 3 : 2;
    for (const entry of topEntries) {
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        visitWidgetDir(
          path.join(containerAbs, entry.name),
          `${containerRel}/${entry.name}`,
          1,
          maxDepth,
        );
      }
    }
  };

  const walkNextApp = (dirAbs: string, dirRel: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dirAbs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === "node_modules" || entry.name.startsWith(".")) {
        continue;
      }
      const nextAbs = path.join(dirAbs, entry.name);
      const nextRel = `${dirRel}/${entry.name}`;
      if (entry.name === "_shared" && dirRel.includes("[locale]")) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-locale-underscore-shared",
          path: nextRel,
          message: `Shared views belong in '${srcDir}/app/_views/shared/' (without leading underscore), not '${nextRel}/'.`,
          fixHint: `Move '${nextRel}/' to '${srcDir}/app/_views/shared/'.`,
          autoFixable: false,
        });
      }
      if (entry.name === "_components" || entry.name === "_shared" || entry.name === "_views") {
        auditWidgetContainer(nextAbs, nextRel);
      } else {
        walkNextApp(nextAbs, nextRel);
      }
    }
  };

  if (lstatOrUndefined(nextAppRoot)?.isDirectory()) {
    walkNextApp(nextAppRoot, `${srcDir}/app`);
  }
}
