import type { SecurityFinding, SecurityScanReport, SecuritySeverity } from "./types.js";

export type SarifLevel = "error" | "warning" | "note";

export type SarifRule = {
  id: string;
  shortDescription: { text: string };
};

export type SarifResult = {
  ruleId: string;
  level: SarifLevel;
  message: { text: string };
  locations: Array<{
    physicalLocation: {
      artifactLocation: { uri: string };
      region?: { startLine: number; startColumn?: number };
    };
  }>;
  suppressions?: Array<{
    kind: "external";
    justification: string;
  }>;
};

export type SarifLog = {
  $schema: "https://json.schemastore.org/sarif-2.1.0.json";
  version: "2.1.0";
  runs: Array<{
    tool: {
      driver: {
        name: "zealakit-security-audit";
        rules: SarifRule[];
      };
    };
    results: SarifResult[];
  }>;
};

function severityToSarifLevel(severity: SecuritySeverity): SarifLevel {
  if (severity === "block") return "error";
  if (severity === "warn") return "warning";
  return "note";
}

function toSarifResult(finding: SecurityFinding): SarifResult {
  const result: SarifResult = {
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
export function formatSecurityReportSarif(report: SecurityScanReport): SarifLog {
  const ruleMap = new Map<string, string>();
  for (const f of report.findings) {
    if (!ruleMap.has(f.ruleId)) {
      ruleMap.set(f.ruleId, f.rationale);
    }
  }
  const rules: SarifRule[] = [...ruleMap.entries()].map(([id, text]) => ({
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
