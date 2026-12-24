import fs from "node:fs";
import path from "node:path";

import { ECOSYSTEMS } from "./constants.js";
import { DISCIPLINES, type DisciplineId } from "./constants/disciplines.js";
import { KIT_VERSION, readTextInsideRoot } from "./scaffold/paths.js";
import type { EcosystemId, ExternalRecipeInfo } from "./types.js";

export type ProductDocCheckConfig = {
  /** Relative POSIX spec directories inside repo root (default: ["docs/product", "specs"]). */
  paths?: string[];
};

export const PROJECT_MANIFEST_FILE = "zealakit.json";
export const PROJECT_MANIFEST_SCHEMA_VERSION = 1;

export type ProjectTopologySibling = {
  name: string;
  repo: string;
  template: string;
  ecosystem: EcosystemId;
};

export const CONTRACT_STRATEGIES = [
  "openapi-json-schema",
  "protobuf-grpc",
  "asyncapi-events",
  "graphql-sdl",
] as const;
export type ContractStrategy = (typeof CONTRACT_STRATEGIES)[number];

export type ProjectTopology = {
  mode: "polyrepo";
  group: string;
  member: string;
  contractStrategy: ContractStrategy;
  contractStrategies?: ContractStrategy[];
  siblings: ProjectTopologySibling[];
};

/** Record of how a project was generated; read by `add` / `upgrade` / `doctor`. */
export type ProjectManifest = {
  $schema: string;
  schemaVersion: typeof PROJECT_MANIFEST_SCHEMA_VERSION;
  kitVersion: string;
  ecosystem: EcosystemId;
  template: string;
  /** Resolved apply order (defaults + `dependsOn` included). */
  recipes: string[];
  /** What the user asked for, before defaults and dependency expansion. */
  requestedRecipes: string[];
  createdAt: string;
  /** Recipes that came from outside the kit (data-only); re-resolved by `add` / `doctor` / `outdated`. */
  externalRecipes?: Array<ExternalRecipeInfo & { id: string }>;
  /** Optional multi-service topology metadata when scaffolded in `--mode polyrepo`. */
  topology?: ProjectTopology;
  /** Optional opted-in non-code disciplines (e.g. `["product"]`). */
  disciplines?: DisciplineId[];
  /** Optional configuration for discipline document checks. */
  docCheck?: ProductDocCheckConfig;
};

export type ProjectManifestInput = {
  ecosystem: EcosystemId;
  template: string;
  recipes: string[];
  requestedRecipes: string[];
  kitVersion?: string;
  createdAt?: string;
  externalRecipes?: Array<ExternalRecipeInfo & { id: string }>;
  topology?: ProjectTopology;
  disciplines?: DisciplineId[];
  docCheck?: ProductDocCheckConfig;
  targetDir?: string;
};

export const PROJECT_MANIFEST_SCHEMA_PATH = "./node_modules/zealakit/schema/zealakit.schema.json";

/**
 * Locate `<root>/node_modules/zealakit/schema/<file>` at `targetDir` or any ancestor directory,
 * returning a forward-slash relative path for `$schema`, or `undefined` when not installed locally.
 */
export function resolveLocalSchemaPath(
  targetDir: string,
  schemaFileName: "zealakit.schema.json" | "zealakit-stack.schema.json" = "zealakit.schema.json",
): string | undefined {
  const resolvedTarget = path.resolve(targetDir);
  let current = resolvedTarget;
  while (true) {
    const candidate = path.join(current, "node_modules", "zealakit", "schema", schemaFileName);
    if (fs.existsSync(candidate)) {
      const relative = path.relative(resolvedTarget, candidate).split(path.sep).join("/");
      return relative.startsWith(".") ? relative : `./${relative}`;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

export function projectManifestSchemaUrl(
  kitVersion: string = KIT_VERSION,
  targetDir?: string,
  schemaFileName: "zealakit.schema.json" | "zealakit-stack.schema.json" = "zealakit.schema.json",
): string {
  const localPath = targetDir ? resolveLocalSchemaPath(targetDir, schemaFileName) : undefined;
  return localPath ?? `https://unpkg.com/zealakit@${kitVersion}/schema/${schemaFileName}`;
}

export function buildProjectManifest(input: ProjectManifestInput): ProjectManifest {
  const kitVersion = input.kitVersion ?? KIT_VERSION;
  return {
    $schema: projectManifestSchemaUrl(kitVersion, input.targetDir, "zealakit.schema.json"),
    schemaVersion: PROJECT_MANIFEST_SCHEMA_VERSION,
    kitVersion,
    ecosystem: input.ecosystem,
    template: input.template,
    recipes: [...input.recipes],
    requestedRecipes: [...input.requestedRecipes],
    createdAt: input.createdAt ?? new Date().toISOString(),
    ...(input.externalRecipes && input.externalRecipes.length > 0
      ? { externalRecipes: input.externalRecipes }
      : {}),
    ...(input.topology ? { topology: input.topology } : {}),
    ...(input.disciplines && input.disciplines.length > 0
      ? { disciplines: [...new Set(input.disciplines)] }
      : {}),
    ...(input.docCheck ? { docCheck: input.docCheck } : {}),
  };
}

export function serializeProjectManifest(manifest: ProjectManifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export type ProjectManifestParse =
  | { ok: true; manifest: ProjectManifest }
  | { ok: false; errors: string[] };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSafeSpecDirPath(value: string): boolean {
  if (
    value.length === 0 ||
    value.length > 128 ||
    value.startsWith("/") ||
    value.includes("\\") ||
    value.includes("\0") ||
    /[\r\n\u202a-\u202e\u2066-\u2069]/.test(value) ||
    value.includes(String.fromCodePoint(0x1b))
  ) {
    return false;
  }
  const trimmed = value.replace(/\/+$/, "");
  if (trimmed === "" || trimmed === ".") return false;
  return trimmed.split("/").every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

/** Validate optional `disciplines` and `docCheck` fields shared by v1 and v2 manifests. */
export function parseDisciplineManifestFields(
  data: Record<string, unknown>,
  fileLabel: string,
): {
  disciplines?: DisciplineId[];
  docCheck?: ProductDocCheckConfig;
  errors: string[];
} {
  const errors: string[] = [];
  let disciplines: DisciplineId[] | undefined;
  if (data.disciplines !== undefined) {
    if (
      !isStringArray(data.disciplines) ||
      data.disciplines.some((item) => !(DISCIPLINES as readonly string[]).includes(item))
    ) {
      errors.push(
        `${fileLabel} field 'disciplines' must be an array of known discipline ids (${DISCIPLINES.join(", ")}).`,
      );
    } else {
      disciplines = [...new Set(data.disciplines as DisciplineId[])];
    }
  }

  let docCheck: ProductDocCheckConfig | undefined;
  if (data.docCheck !== undefined) {
    if (
      typeof data.docCheck !== "object" ||
      data.docCheck === null ||
      Array.isArray(data.docCheck)
    ) {
      errors.push(`${fileLabel} field 'docCheck' must be an object { paths?: string[] }.`);
    } else {
      const raw = data.docCheck as Record<string, unknown>;
      if (Object.keys(raw).some((k) => k !== "paths")) {
        errors.push(`${fileLabel} field 'docCheck' contains unsupported keys.`);
      }
      if (raw.paths !== undefined) {
        if (
          !isStringArray(raw.paths) ||
          raw.paths.length < 1 ||
          raw.paths.length > 16 ||
          raw.paths.some((p) => !isSafeSpecDirPath(p))
        ) {
          errors.push(
            `${fileLabel} field 'docCheck.paths' must be 1..16 safe relative POSIX directory paths.`,
          );
        } else {
          docCheck = { paths: [...new Set(raw.paths.map((p) => p.replace(/\/+$/, "")))] };
        }
      } else {
        docCheck = {};
      }
    }
  }

  return { disciplines, docCheck, errors };
}

/** Validate untrusted JSON (a hand-edited or newer-schema file) without throwing. */
export function parseProjectManifest(json: unknown): ProjectManifestParse {
  if (typeof json !== "object" || json === null || Array.isArray(json)) {
    return { ok: false, errors: [`${PROJECT_MANIFEST_FILE} must contain a JSON object.`] };
  }
  const data = json as Record<string, unknown>;
  const errors: string[] = [];

  if (data.schemaVersion !== PROJECT_MANIFEST_SCHEMA_VERSION) {
    errors.push(
      `${PROJECT_MANIFEST_FILE} schemaVersion must be ${PROJECT_MANIFEST_SCHEMA_VERSION} (got ${JSON.stringify(data.schemaVersion)}).`,
    );
  }
  const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]{1,64})?(?:\+[0-9A-Za-z.-]{1,64})?$/;
  const SAFE_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const HAS_CONTROL_OR_NEWLINE_RE = /[\r\n\u202a-\u202e\u2066-\u2069]/;
  const hasControlOrNewline = (val: string): boolean =>
    HAS_CONTROL_OR_NEWLINE_RE.test(val) ||
    val.includes("\0") ||
    val.includes(String.fromCodePoint(0x1b));

  for (const field of ["kitVersion", "template", "createdAt"] as const) {
    if (typeof data[field] !== "string" || data[field] === "") {
      errors.push(`${PROJECT_MANIFEST_FILE} field '${field}' must be a non-empty string.`);
    }
  }
  if (typeof data.kitVersion === "string" && !SEMVER_RE.test(data.kitVersion)) {
    errors.push(`${PROJECT_MANIFEST_FILE} field 'kitVersion' must be a valid semver string.`);
  }
  if (typeof data.template === "string" && !SAFE_ID_RE.test(data.template)) {
    errors.push(`${PROJECT_MANIFEST_FILE} field 'template' must be a valid template identifier.`);
  }
  if (
    typeof data.createdAt === "string" &&
    (data.createdAt.length > 64 || hasControlOrNewline(data.createdAt))
  ) {
    errors.push(`${PROJECT_MANIFEST_FILE} field 'createdAt' contains invalid characters.`);
  }
  if (!(ECOSYSTEMS as readonly string[]).includes(data.ecosystem as string)) {
    errors.push(`${PROJECT_MANIFEST_FILE} field 'ecosystem' must be a known ecosystem.`);
  }
  for (const field of ["recipes", "requestedRecipes"] as const) {
    if (
      !isStringArray(data[field]) ||
      (data[field] as string[]).some((item) => !SAFE_ID_RE.test(item))
    ) {
      errors.push(
        `${PROJECT_MANIFEST_FILE} field '${field}' must be an array of valid recipe identifiers.`,
      );
    }
  }
  let externalRecipes: ProjectManifest["externalRecipes"];
  if (data.externalRecipes !== undefined) {
    const list = data.externalRecipes;
    const valid =
      Array.isArray(list) &&
      list.every((item) => {
        if (typeof item !== "object" || item === null) return false;
        const rec = item as Record<string, unknown>;
        return (
          typeof rec.id === "string" &&
          SAFE_ID_RE.test(rec.id) &&
          typeof rec.source === "string" &&
          rec.source.length > 0 &&
          rec.source.length <= 256 &&
          !hasControlOrNewline(rec.source)
        );
      });
    if (!valid) {
      errors.push(
        `${PROJECT_MANIFEST_FILE} field 'externalRecipes' must be an array of { id, source, ref?, sha? }.`,
      );
    } else {
      externalRecipes = (list as Array<Record<string, unknown>>).map((item) => {
        const entry: ExternalRecipeInfo & { id: string } = {
          id: item.id as string,
          source: item.source as string,
        };
        if (typeof item.ref === "string") entry.ref = item.ref;
        if (typeof item.sha === "string") entry.sha = item.sha;
        if (typeof item.treeHash === "string") entry.treeHash = item.treeHash;
        return entry;
      });
    }
  }
  let topology: ProjectTopology | undefined;
  if (data.topology !== undefined) {
    const raw = data.topology;
    const isRecord = (v: unknown): v is Record<string, unknown> =>
      typeof v === "object" && v !== null && !Array.isArray(v);
    const validStrategy =
      isRecord(raw) &&
      typeof raw.contractStrategy === "string" &&
      (CONTRACT_STRATEGIES as readonly string[]).includes(raw.contractStrategy);
    const validStrategies =
      !isRecord(raw) ||
      raw.contractStrategies === undefined ||
      (Array.isArray(raw.contractStrategies) &&
        raw.contractStrategies.every(
          (item) =>
            typeof item === "string" && (CONTRACT_STRATEGIES as readonly string[]).includes(item),
        ));
    const valid =
      isRecord(raw) &&
      raw.mode === "polyrepo" &&
      typeof raw.group === "string" &&
      raw.group.length > 0 &&
      typeof raw.member === "string" &&
      raw.member.length > 0 &&
      validStrategy &&
      validStrategies &&
      Array.isArray(raw.siblings) &&
      raw.siblings.every(
        (s) =>
          isRecord(s) &&
          typeof s.name === "string" &&
          s.name.length > 0 &&
          typeof s.repo === "string" &&
          s.repo.length > 0 &&
          typeof s.template === "string" &&
          s.template.length > 0 &&
          (ECOSYSTEMS as readonly string[]).includes(s.ecosystem as string),
      );
    if (!valid) {
      errors.push(
        `${PROJECT_MANIFEST_FILE} field 'topology' must be { mode: "polyrepo", group, member, contractStrategy, contractStrategies?, siblings[] }.`,
      );
    } else {
      const top = raw as Record<string, unknown>;
      topology = {
        mode: "polyrepo",
        group: top.group as string,
        member: top.member as string,
        contractStrategy: top.contractStrategy as ContractStrategy,
        ...(Array.isArray(top.contractStrategies)
          ? { contractStrategies: top.contractStrategies as ContractStrategy[] }
          : {}),
        siblings: (top.siblings as Array<Record<string, unknown>>).map((s) => ({
          name: s.name as string,
          repo: s.repo as string,
          template: s.template as string,
          ecosystem: s.ecosystem as EcosystemId,
        })),
      };
    }
  }
  const discFields = parseDisciplineManifestFields(data, PROJECT_MANIFEST_FILE);
  errors.push(...discFields.errors);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    manifest: {
      $schema:
        typeof data.$schema === "string"
          ? data.$schema
          : projectManifestSchemaUrl(data.kitVersion as string),
      schemaVersion: PROJECT_MANIFEST_SCHEMA_VERSION,
      kitVersion: data.kitVersion as string,
      ecosystem: data.ecosystem as EcosystemId,
      template: data.template as string,
      recipes: [...(data.recipes as string[])],
      requestedRecipes: [...(data.requestedRecipes as string[])],
      createdAt: data.createdAt as string,
      ...(externalRecipes ? { externalRecipes } : {}),
      ...(topology ? { topology } : {}),
      ...(discFields.disciplines ? { disciplines: discFields.disciplines } : {}),
      ...(discFields.docCheck ? { docCheck: discFields.docCheck } : {}),
    },
  };
}

/** Read and validate `<dir>/zealakit.json`; `undefined` when the file does not exist. */
export function readProjectManifest(dir: string): ProjectManifestParse | undefined {
  const file = path.join(dir, PROJECT_MANIFEST_FILE);
  try {
    fs.lstatSync(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    return {
      ok: false,
      errors: [`${PROJECT_MANIFEST_FILE} could not be inspected in '${dir}'.`],
    };
  }
  const raw = readTextInsideRoot(dir, PROJECT_MANIFEST_FILE, { maxBytes: 512 * 1024 });
  if (raw === undefined) {
    return {
      ok: false,
      errors: [
        `${PROJECT_MANIFEST_FILE} is unreadable, oversized, or a symbolic link outside '${dir}'.`,
      ],
    };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    return {
      ok: false,
      errors: [
        `${PROJECT_MANIFEST_FILE} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }
  return parseProjectManifest(json);
}
