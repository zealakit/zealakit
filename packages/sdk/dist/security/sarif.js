function severityToSarifLevel(severity) {
    if (severity === "block")
        return "error";
    if (severity === "warn")
        return "warning";
    return "note";
}
function toSarifResult(finding) {
    const result = {
        ruleId: finding.ruleId,
        level: severityToSarifLevel(finding.waivedFrom ?? finding.severity),
        message: { text: finding.rationale },
        locations: [
            {
                physicalLocation: {
                    artifactLocation: { uri: finding.path },
                    ...(finding.line
                        ? {
                            region: {
                                startLine: finding.line,
                                ...(finding.column ? { startColumn: finding.column } : {}),
                            },
                        }
                        : {}),
                },
            },
        ],
    };
    if (finding.waivedFrom !== undefined) {
        result.suppressions = [
            {
                kind: "external",
                justification: `Waived via explicit hash-bound baseline (${finding.contentHash.slice(0, 19)}).`,
            },
        ];
    }
    return result;
}
/**
 * Format a Zealakit `SecurityScanReport` as SARIF 2.1.0 JSON for CI code-scanning ingestion.
 */
export function formatSecurityReportSarif(report) {
    const ruleMap = new Map();
    for (const f of report.findings) {
        if (!ruleMap.has(f.ruleId)) {
            ruleMap.set(f.ruleId, f.rationale);
        }
    }
    const rules = [...ruleMap.entries()].map(([id, text]) => ({
        id,
        shortDescription: { text },
    }));
    return {
        $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        version: "2.1.0",
        runs: [
            {
                tool: {
                    driver: {
                        name: "zealakit-security-audit",
                        rules,
                    },
                },
                results: report.findings.map(toSarifResult),
            },
        ],
    };
}
