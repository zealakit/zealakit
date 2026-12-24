#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { analyzeUxDocument, UXUI_PACK_META } from "./index.js";
const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const json = args.has("--json");
const init = args.has("--init");
const strict = args.has("--strict");
const auditIdx = rawArgs.indexOf("--audit");
const targetRel = "docs/product/uxui-spec.md";
const STARTER_UX_SPEC = `---
schemaVersion: 1
docType: ux-spec
id: UX-SPEC-001
title: Text-Only UX/UI Specification
status: draft
surfaceMode: operate
---

## Overview & Surface Context

TBD(@owner)

## Design Tokens

- Surface / ink / accent semantic tokens (text-only Markdown default; no HTML/image mockups).

## Component & Slot Map

TBD(@owner)

## State Matrix

- default / loading / empty / error / validation / permission-denied / overflow / responsive

## Accessibility & Keyboard

WCAG AA contrast and full keyboard navigation.

## Microcopy & Flows

TBD(@owner)
`;
const writtenFiles = [];
if (init) {
    const abs = path.resolve(process.cwd(), targetRel);
    if (!fs.existsSync(abs)) {
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, STARTER_UX_SPEC, "utf-8");
        writtenFiles.push(targetRel);
    }
}
if (auditIdx >= 0) {
    const candidate = rawArgs[auditIdx + 1];
    const auditPath = path.resolve(process.cwd(), candidate && !candidate.startsWith("-") ? candidate : targetRel);
    if (!fs.existsSync(auditPath)) {
        const payload = { ok: false, error: "not_found", path: auditPath };
        console.log(json ? JSON.stringify(payload) : `Audit file not found: ${auditPath}`);
        process.exitCode = 3;
    }
    else {
        const content = fs.readFileSync(auditPath, "utf-8");
        const result = analyzeUxDocument({
            relativePath: path.relative(process.cwd(), auditPath) || path.basename(auditPath),
            content,
        });
        const summary = { p0: 0, p1: 0, p2: 0, p3: 0 };
        for (const f of result.slopFindings) {
            if (f.priority === "P0")
                summary.p0 += 1;
            else if (f.priority === "P1")
                summary.p1 += 1;
            else if (f.priority === "P2")
                summary.p2 += 1;
            else
                summary.p3 += 1;
        }
        const ok = strict ? summary.p0 === 0 && summary.p1 === 0 : summary.p0 === 0;
        if (json) {
            console.log(JSON.stringify({
                ok,
                pack: UXUI_PACK_META,
                mode: "text-only",
                path: auditPath,
                diagnostics: result.diagnostics,
                summary,
            }));
        }
        else {
            console.log(`@zealakit/pack-uxui audit [${ok ? "PASS" : "FAIL"}] — P0:${summary.p0} P1:${summary.p1} P2:${summary.p2} P3:${summary.p3}`);
            for (const d of result.diagnostics) {
                console.log(`  [${d.severity.toUpperCase()}] ${d.code}: ${d.message}`);
            }
        }
        if (!ok)
            process.exitCode = 3;
    }
}
else if (json) {
    console.log(JSON.stringify({
        ok: true,
        pack: UXUI_PACK_META,
        tool: UXUI_PACK_META,
        mode: "text-only",
        targetArtifact: targetRel,
        ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
    }));
}
else {
    console.log(`@zealakit/pack-uxui (protocol v${UXUI_PACK_META.protocolVersion}, text-only default)`);
    if (writtenFiles.length > 0)
        console.log(`Created: ${writtenFiles.join(", ")}`);
}
