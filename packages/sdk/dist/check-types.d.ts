export type DiagnosticSeverity = "error" | "warn" | "info";
export type CheckCategory = "manifest" | "layout" | "agent-skills" | "security" | "architecture" | "dependencies" | "env" | "toolchain" | "product-docs";
export type StructureDiagnostic = {
    code: string;
    category: CheckCategory;
    severity: DiagnosticSeverity;
    rule: string;
    path?: string;
    message: string;
    fixHint?: string;
    autoFixable: boolean;
};
export type CheckSummary = {
    errors: number;
    warnings: number;
    info: number;
    autoFixable: number;
};
export type AppliedStructureFix = {
    code: string;
    path?: string;
    action: string;
};
export declare function compareKitVersions(a: string, b: string): number;
