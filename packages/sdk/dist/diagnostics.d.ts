/** Stable CLI exit codes (CI can treat any non-zero as failure). */
export declare const ExitCode: {
    /** Success, or user cancelled interactively */
    readonly OK: 0;
    /** Unexpected internal / filesystem failure */
    readonly INTERNAL: 1;
    /** Bad flags or missing required arguments */
    readonly USAGE: 2;
    /** Invalid template/recipe, conflicts, incompatibility, blocked dry-run */
    readonly VALIDATION: 3;
};
export type ExitCode = (typeof ExitCode)[keyof typeof ExitCode];
/**
 * The scaffold was rejected by validation (preflight plan blockers or the
 * post-generation output checks). Consumers map this to `ExitCode.VALIDATION`
 * instead of treating it as an unexpected internal failure.
 */
export declare class ScaffoldValidationError extends Error {
    /** Individual validation messages, in the order they were reported. */
    readonly errors: string[];
    constructor(message: string, errors?: string[]);
}
export type Diagnostic = {
    title: string;
    selected?: string[];
    reason?: string;
    resolution?: string;
};
/** Multi-line, actionable error/warning body (no trailing newline). */
export declare function formatDiagnostic(diagnostic: Diagnostic): string;
export declare function recipeConflictDiagnostic(category: string, recipeIds: string[]): Diagnostic;
export declare function unknownRecipesDiagnostic(ids: string[]): Diagnostic;
export declare function unknownTemplateDiagnostic(templateId: string, available: string[]): Diagnostic;
export declare function incompatDiagnostic(recipeId: string, reason: string, alternatives: string[]): Diagnostic;
export declare function missingDependencyDiagnostic(recipeId: string, requiredBy: string): Diagnostic;
export declare function circularDependencyDiagnostic(cycle: string[]): Diagnostic;
