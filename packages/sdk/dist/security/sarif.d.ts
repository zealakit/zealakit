import type { SecurityScanReport } from "./types.js";
export type SarifLevel = "error" | "warning" | "note";
export type SarifRule = {
    id: string;
    shortDescription: {
        text: string;
    };
};
export type SarifResult = {
    ruleId: string;
    level: SarifLevel;
    message: {
        text: string;
    };
    locations: Array<{
        physicalLocation: {
            artifactLocation: {
                uri: string;
            };
            region?: {
                startLine: number;
                startColumn?: number;
            };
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
/**
 * Format a Zealakit `SecurityScanReport` as SARIF 2.1.0 JSON for CI code-scanning ingestion.
 */
export declare function formatSecurityReportSarif(report: SecurityScanReport): SarifLog;
