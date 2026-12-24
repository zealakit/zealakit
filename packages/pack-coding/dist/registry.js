/**
 * Decoupled coding ecosystem registry inside `@zealakit/pack-coding`.
 * Holds zero imports from `internal/core` so Core and Coding stay acyclic.
 */
export class CodingRegistry {
    entries = new Map();
    register(entry) {
        this.entries.set(entry.ecosystem, entry);
    }
    list() {
        return [...this.entries.values()];
    }
    has(ecosystem) {
        return this.entries.has(ecosystem);
    }
}
export function createDefaultCodingRegistry() {
    const reg = new CodingRegistry();
    reg.register({ ecosystem: "node", packageName: "@zealakit/ecosystem-node" });
    reg.register({ ecosystem: "go", packageName: "@zealakit/ecosystem-go" });
    reg.register({ ecosystem: "python", packageName: "@zealakit/ecosystem-python" });
    reg.register({ ecosystem: "rust", packageName: "@zealakit/ecosystem-rust" });
    return reg;
}
