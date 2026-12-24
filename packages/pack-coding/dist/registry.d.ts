export type CodingEcosystemId = "node" | "go" | "python" | "rust";
export type CodingRegistryEntry = {
    ecosystem: CodingEcosystemId;
    packageName: string;
};
/**
 * Decoupled coding ecosystem registry inside `@zealakit/pack-coding`.
 * Holds zero imports from `internal/core` so Core and Coding stay acyclic.
 */
export declare class CodingRegistry {
    private readonly entries;
    register(entry: CodingRegistryEntry): void;
    list(): CodingRegistryEntry[];
    has(ecosystem: CodingEcosystemId): boolean;
}
export declare function createDefaultCodingRegistry(): CodingRegistry;
