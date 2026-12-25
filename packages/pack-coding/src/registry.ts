export type CodingEcosystemId = "node" | "go" | "python" | "rust" | "godot";

export type CodingRegistryEntry = {
  ecosystem: CodingEcosystemId;
  packageName: string;
};

/**
 * Decoupled coding ecosystem registry inside `@zealakit/zlk-pack-coding`.
 * Holds zero imports from `internal/core` so Core and Coding stay acyclic.
 */
export class CodingRegistry {
  private readonly entries = new Map<CodingEcosystemId, CodingRegistryEntry>();

  register(entry: CodingRegistryEntry): void {
    this.entries.set(entry.ecosystem, entry);
  }

  list(): CodingRegistryEntry[] {
    return [...this.entries.values()];
  }

  has(ecosystem: CodingEcosystemId): boolean {
    return this.entries.has(ecosystem);
  }
}

export function createDefaultCodingRegistry(): CodingRegistry {
  const reg = new CodingRegistry();
  reg.register({ ecosystem: "node", packageName: "@zealakit/ecosystem-node" });
  reg.register({ ecosystem: "go", packageName: "@zealakit/ecosystem-go" });
  reg.register({ ecosystem: "python", packageName: "@zealakit/ecosystem-python" });
  reg.register({ ecosystem: "rust", packageName: "@zealakit/ecosystem-rust" });
  reg.register({ ecosystem: "godot", packageName: "@zealakit/ecosystem-godot" });
  return reg;
}
