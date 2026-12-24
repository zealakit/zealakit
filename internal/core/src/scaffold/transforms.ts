import fs from "node:fs";

import { getTemplateOverlayId } from "../registry/index.js";
import type { RecipeConfig, RecipeFileTransform } from "../types.js";
import { assertStagingRealPath, resolveStagingPath } from "./paths.js";

export function getRecipeTransforms(
  recipe: RecipeConfig,
  templateId: string,
): RecipeFileTransform[] {
  return (
    recipe.fileTransforms?.[templateId] ??
    recipe.fileTransforms?.[getTemplateOverlayId(templateId)] ??
    []
  );
}

/** `JSON.stringify` with 2-space indent that keeps arrays of scalars on one line. */
export function stringifyJsonDocument(value: unknown): string {
  const render = (node: unknown, indent: string): string => {
    if (Array.isArray(node)) {
      if (node.length === 0) return "[]";
      if (node.every((item) => item === undefined || item === null || typeof item !== "object")) {
        return `[${node.map((item) => (item === undefined ? "null" : JSON.stringify(item))).join(", ")}]`;
      }
      const inner = `${indent}  `;
      return `[\n${node
        .map((item) => `${inner}${item === undefined ? "null" : render(item, inner)}`)
        .join(",\n")}\n${indent}]`;
    }
    if (node !== null && typeof node === "object") {
      const entries = Object.entries(node as Record<string, unknown>).filter(
        ([, item]) => item !== undefined,
      );
      if (entries.length === 0) return "{}";
      const inner = `${indent}  `;
      const body = entries
        .map(([key, item]) => `${inner}${JSON.stringify(key)}: ${render(item, inner)}`)
        .join(",\n");
      return `{\n${body}\n${indent}}`;
    }
    return JSON.stringify(node) ?? "null";
  };
  return `${render(value, "")}\n`;
}

/** Pure text transform; throws when a pattern does not match so recipes never silently no-op. */
export function transformSource(
  recipeId: string,
  transform: RecipeFileTransform,
  raw: string,
): string {
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";

  if (transform.append !== undefined) {
    const line = transform.append.trim();
    if (!line) {
      throw new Error(`Recipe '${recipeId}' append transform for ${transform.file} is empty`);
    }
    if (raw.includes(line)) {
      return raw;
    }
    const body = transform.append.replace(/\r?\n$/, "");
    return `${raw.trimEnd()}${eol}${body}${eol}`;
  }

  if (transform.json) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`Recipe '${recipeId}' json transform: ${transform.file} is not valid JSON`);
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error(
        `Recipe '${recipeId}' json transform: ${transform.file} must contain a JSON object`,
      );
    }
    transform.json(parsed as Record<string, unknown>);
    return stringifyJsonDocument(parsed);
  }

  if (transform.marker !== undefined) {
    if (
      transform.marker === "" ||
      transform.insert === undefined ||
      transform.insert.trim() === ""
    ) {
      throw new Error(`Recipe '${recipeId}' marker transform for ${transform.file} is invalid`);
    }
    const lines = raw.split(/\r?\n/);
    const index = lines.findIndex((line) => line.includes(transform.marker as string));
    if (index === -1) {
      throw new Error(
        `Recipe '${recipeId}' marker '${transform.marker}' not found in ${transform.file}`,
      );
    }
    const indent = /^\s*/.exec(lines[index] ?? "")?.[0] ?? "";
    const inserted = transform.insert
      .replace(/\r?\n$/, "")
      .split(/\r?\n/)
      .map((line) => (line === "" ? line : `${indent}${line}`));
    lines.splice(transform.position === "before" ? index : index + 1, 0, ...inserted);
    return lines.join(eol);
  }

  if (transform.pattern && transform.replacement !== undefined) {
    const next =
      typeof transform.replacement === "function"
        ? raw.replace(transform.pattern, transform.replacement)
        : raw.replace(transform.pattern, transform.replacement);
    if (next === raw) {
      throw new Error(`Recipe '${recipeId}' transform did not match in ${transform.file}`);
    }
    return next;
  }

  throw new Error(
    `Recipe '${recipeId}' transform for ${transform.file} needs either append, marker/insert, json, or pattern/replacement`,
  );
}

export function applyFileTransforms(
  recipe: RecipeConfig,
  templateId: string,
  targetDir: string,
): void {
  for (const transform of getRecipeTransforms(recipe, templateId)) {
    // Transforms only ever touch generated files inside the staging directory.
    const filePath = resolveStagingPath(targetDir, transform.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Recipe '${recipe.id}' transform target not found: ${transform.file}`);
    }
    assertStagingRealPath(targetDir, filePath);

    const raw = fs.readFileSync(filePath, "utf-8");
    const next = transformSource(recipe.id, transform, raw);
    if (next !== raw) {
      fs.writeFileSync(filePath, next, "utf-8");
    }
  }
}
