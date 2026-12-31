import {
  type CliMetadata,
  computeResourceBudget,
  ExitCode,
  INFO_COMMAND,
  INFO_SCHEMA_VERSION,
  type InfoFilterInput,
  type InfoResponse,
  type InfoSchemaVersion,
  listLoadedSatellites,
  type MetadataQueryResult,
  queryMetadata,
} from "@zealakit/core/internal";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/zlk-sdk/satellite";
import pc from "picocolors";

import { emitJson, emitJsonError } from "./json-output.js";
import { readKitManifest } from "./manifest.js";
import { printError } from "./output.js";

export type { InfoResponse, InfoSchemaVersion };
export { INFO_SCHEMA_VERSION };

/** Raw CLI options for `zealakit info` (strings validated by the query layer). */
export type InfoCommandOptions = {
  json?: boolean;
  ecosystem?: string;
  discipline?: string;
  scope?: string;
  uiFramework?: string;
  template?: string;
  recipe?: string;
  category?: string;
  query?: string;
  includeCatalog?: boolean;
  protocol?: boolean;
};

/** CLI/package metadata is CLI-owned; core never reads the root package.json. */
export function readCliMetadata(): CliMetadata {
  const manifest = readKitManifest();
  return {
    name: manifest.name,
    bin: "zealakit",
    version: manifest.version,
    description: manifest.description ?? null,
    homepage: manifest.homepage ?? null,
    engines: manifest.engines ?? {},
    usage: {
      create: "zealakit create",
      scaffold: "zealakit create <project-name> -t <template> -w <recipe,recipe> -y",
      dryRun: "zealakit create <project-name> -t <template> -w <recipe,recipe> --dry-run",
      info: "zealakit info --json",
    },
  };
}

function toFilterInput(options: InfoCommandOptions): InfoFilterInput {
  return {
    ...(options.ecosystem !== undefined ? { ecosystem: options.ecosystem } : {}),
    ...(options.discipline !== undefined ? { discipline: options.discipline } : {}),
    ...(options.scope !== undefined ? { scope: options.scope } : {}),
    ...(options.uiFramework !== undefined ? { uiFramework: options.uiFramework } : {}),
    ...(options.template !== undefined ? { templateId: options.template } : {}),
    ...(options.recipe !== undefined ? { recipeId: options.recipe } : {}),
    ...(options.category !== undefined ? { category: options.category } : {}),
    ...(options.query !== undefined ? { query: options.query } : {}),
    ...(options.includeCatalog ? { includeCatalog: true } : {}),
  };
}

function toInfoResponse(query: Extract<MetadataQueryResult, { ok: true }>): InfoResponse {
  return {
    schemaVersion: INFO_SCHEMA_VERSION,
    command: INFO_COMMAND,
    filters: query.filter,
    data: query.data,
  };
}

/** Shared metadata snapshot used by `info` (throws on an invalid filter). */
export function buildInfoResponse(options: InfoCommandOptions = {}): InfoResponse {
  const query = queryMetadata(toFilterInput(options), { cli: readCliMetadata() });
  if (!query.ok) {
    throw new Error(query.errors.join("\n"));
  }
  return toInfoResponse(query);
}

function filterLines(response: InfoResponse): string[] {
  const entries = Object.entries(response.filters);
  if (entries.length === 0) {
    return [];
  }
  return [pc.bold("Filters"), ...entries.map(([key, value]) => `  ${key}: ${String(value)}`), ""];
}

function formatInfo(response: InfoResponse): string {
  const { data } = response;
  const lines: string[] = [`${pc.bold(data.cli?.name ?? "zealakit")} ${data.cli?.version ?? ""}`];
  lines.push("", ...filterLines(response), pc.bold("Templates"));
  if (data.templates.length === 0) {
    lines.push(`  ${pc.dim("(none)")}`);
  }
  for (const template of data.templates) {
    const tags = [template.scope, template.uiFramework, template.runtime]
      .filter(Boolean)
      .join(", ");
    const flags = template.isDefault ? pc.dim(" [default]") : "";
    lines.push(
      `  ${pc.cyan(template.id.padEnd(20))} ${template.label} ${pc.dim(`(${tags})`)}${flags}`,
    );
  }

  lines.push("", pc.bold("Recipes"));
  if (data.recipes.length === 0) {
    lines.push(`  ${pc.dim("(none)")}`);
  }
  for (const recipe of data.recipes) {
    const flags = [recipe.exclusive ? "exclusive" : null, recipe.default ? "auto" : null]
      .filter(Boolean)
      .join(", ");
    lines.push(
      `  ${pc.cyan(recipe.id.padEnd(22))} ${recipe.categories.join("/").padEnd(26)} ${recipe.templates.join(", ")}${flags ? pc.dim(` [${flags}]`) : ""}`,
    );
    if (recipe.catalogPackages && recipe.catalogPackages.length > 0 && response.filters.recipeId) {
      for (const pkg of recipe.catalogPackages) {
        const uiTag = pkg.requiresUiEngine ? "ui-engine" : "no-ui-engine";
        const exportsLabel = pkg.exports.join(", ");
        lines.push(
          `    ${pc.dim(pkg.entityType.padEnd(8))} ${pkg.name}@${pkg.version} ${pc.dim(`[${uiTag}; ${exportsLabel}]`)} — ${pkg.whenToUse}`,
        );
      }
    }
  }

  if (data.catalog && data.catalog.packages.length > 0) {
    lines.push(
      "",
      pc.bold(
        `Catalog Packages (v${data.catalog.catalogVersion}, ${data.catalog.packages.length}/${data.catalog.totalPackages})`,
      ),
    );
    for (const pkg of data.catalog.packages) {
      const uiTag = pkg.requiresUiEngine ? "ui-engine" : "no-ui-engine";
      lines.push(
        `  ${pc.cyan(pkg.name.padEnd(36))} ${pkg.kind.padEnd(8)} ${pkg.version.padEnd(14)} ${pc.dim(`[${uiTag}]`)} ${pkg.whenToUse}`,
      );
    }
  }

  if (data.disciplines && data.disciplines.length > 0) {
    lines.push("", pc.bold("Disciplines"));
    for (const disc of data.disciplines) {
      lines.push(
        `  ${pc.cyan(disc.id.padEnd(20))} ${disc.name} ${pc.dim(`[skills: ${disc.skills.join(", ")}; docTypes: ${disc.docTypes.join(", ")}]`)}`,
      );
    }
  }

  lines.push("", pc.dim("Use --json for the full machine-readable schema."));
  return lines.join("\n");
}

/**
 * `zealakit info` action.
 *
 * - JSON mode: stdout receives exactly one JSON document (success payload or
 *   `{ ok: false, error }` envelope) and nothing else.
 * - Invalid filters exit with `ExitCode.USAGE` (2).
 */
export function runInfo(options: InfoCommandOptions = {}): ExitCode {
  try {
    if (options.protocol) {
      const loadedSatellites = listLoadedSatellites({ fromMetaUrl: import.meta.url });
      const packs: Record<string, string> = {};
      for (const sat of loadedSatellites) {
        packs[sat.packageName] = sat.installed && sat.version ? sat.version : sat.status;
      }
      const payload = {
        ok: true,
        protocolVersion: SATELLITE_PROTOCOL_VERSION,
        capabilities: ["analytic", "stage-packet", "host-yield", "satellite-router", "workflow"],
        resourceBudget: computeResourceBudget({ weight: "standard" }),
        packs,
        loadedSatellites,
      };
      if (options.json) emitJson(payload);
      else process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
      return ExitCode.OK;
    }
    const query = queryMetadata(toFilterInput(options), { cli: readCliMetadata() });
    if (!query.ok) {
      if (options.json) {
        emitJsonError("usage", query.errors);
      } else {
        for (const message of query.errors) {
          printError(message);
        }
        printError("Run `zealakit info --help` to see available values.");
      }
      return ExitCode.USAGE;
    }

    const response = toInfoResponse(query);
    // Build the whole document first so a failure never writes partial JSON.
    if (options.json) emitJson(response);
    else process.stdout.write(`${formatInfo(response)}\n`);
    return ExitCode.OK;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) emitJsonError("internal", [message]);
    else printError(message);
    return ExitCode.INTERNAL;
  }
}
