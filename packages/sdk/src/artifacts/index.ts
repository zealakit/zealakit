/**
 * Pure zero-dependency runtime validators and manifest sniffers for Zealakit
 * multimedia and 3D artifacts. Shared by `@zealakit/zlk-sdk`, `@zealakit/core`,
 * `zealakit review`, `@zealakit/zlk-pack-multimedia`, and `@zealakit/zlk-pack-3d`.
 */

export type ArtifactManifestKind = "storyboard" | "cue-sheet" | "licenses" | "3d-scene";

export type Scene3dAuditFinding = {
  severity: "error" | "warn" | "info";
  code: string;
  message: string;
};

export type Scene3dAuditReport = {
  verdict: "Pass" | "Warn" | "Fail";
  errors: string[];
  findings: Scene3dAuditFinding[];
};

const VALID_AUDIO_TRACKS = new Set(["bgm", "sfx", "vo", "ambience", "voiceover"]);
const VALID_3D_RENDERERS = new Set(["blender", "vork", "gltf-only"]);
const VALID_3D_UNITS = new Set(["meters", "centimeters"]);
const VALID_3D_FORMATS = new Set(["gltf", "glb", "usd", "obj", "fbx"]);
const VALID_3D_LIGHTS = new Set(["sun", "point", "spot", "area", "hdri"]);
const VALID_GAME_STEMS = new Set(["bgm", "sfx", "vo", "ambience"]);

export function hasForbiddenPrototypeKey(obj: Record<string, unknown>): boolean {
  return (
    Object.hasOwn(obj, "__proto__") ||
    Object.hasOwn(obj, "constructor") ||
    Object.hasOwn(obj, "prototype")
  );
}

/** Recursively check whether any plain object nested inside `value` carries prototype keys. */
export function hasNestedForbiddenPrototypeKey(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((item) => hasNestedForbiddenPrototypeKey(item));
  const rec = value as Record<string, unknown>;
  if (hasForbiddenPrototypeKey(rec)) return true;
  return Object.values(rec).some((item) => hasNestedForbiddenPrototypeKey(item));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isSafeRelativeAssetPath(assetPath: string): boolean {
  if (assetPath.trim().length === 0) return false;
  if (assetPath !== assetPath.trim() || assetPath === ".") return false;
  if (assetPath.includes("\0") || assetPath.includes("\\")) return false;
  if (assetPath.startsWith("/") || /^[A-Za-z]:/.test(assetPath)) return false;
  const parts = assetPath.split("/");
  return !parts.some((seg) => seg === "..");
}

/** Strict runtime validation matching `schema/pack-multimedia-plan.schema.json`. */
export function validateMultimediaPlan(input: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainRecord(input)) {
    return ["Plan must be a JSON object."];
  }
  if (hasNestedForbiddenPrototypeKey(input)) {
    return ["Plan contains forbidden prototype key."];
  }

  const allowedRoot = new Set([
    "schemaVersion",
    "kind",
    "theme",
    "shots",
    "cuts",
    "audioTarget",
    "licenseManifest",
    "approvalRequired",
  ]);
  for (const key of Object.keys(input)) {
    if (!allowedRoot.has(key)) errors.push(`Unexpected property '${key}'.`);
  }

  if (input.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");
  if (input.kind !== "image" && input.kind !== "video" && input.kind !== "audio") {
    errors.push("kind must be 'image', 'video', or 'audio'.");
  }
  if (input.approvalRequired !== true) errors.push("approvalRequired must be true.");
  if (typeof input.licenseManifest !== "string" || input.licenseManifest.trim().length === 0) {
    errors.push("licenseManifest must be a non-empty string.");
  } else if (!isSafeRelativeAssetPath(input.licenseManifest)) {
    errors.push("licenseManifest must be a safe workspace-relative path.");
  }

  const allowedShotKeys = new Set(["id", "durationSec", "description", "transition"]);
  const allowedCutKeys = new Set(["startSec", "endSec", "reason"]);
  const allowedAudioTargetKeys = new Set(["lufs", "truePeakDb"]);
  const allowedThemeKeys = new Set(["primary", "background", "accent"]);

  if (!Array.isArray(input.shots)) {
    errors.push("shots must be an array.");
  } else {
    for (let i = 0; i < input.shots.length; i += 1) {
      const shot = input.shots[i];
      if (!isPlainRecord(shot)) {
        errors.push(`shots[${i}] must be an object.`);
        continue;
      }
      if (hasForbiddenPrototypeKey(shot)) {
        errors.push(`shots[${i}] contains forbidden prototype key.`);
        continue;
      }
      for (const k of Object.keys(shot)) {
        if (!allowedShotKeys.has(k)) errors.push(`Unexpected property 'shots[${i}].${k}'.`);
      }
      if (typeof shot.id !== "string" || shot.id.trim().length === 0) {
        errors.push(`shots[${i}].id must be a non-empty string.`);
      }
      if (
        typeof shot.durationSec !== "number" ||
        !Number.isFinite(shot.durationSec) ||
        shot.durationSec <= 0
      ) {
        errors.push(`shots[${i}].durationSec must be a positive finite number.`);
      }
      if (typeof shot.description !== "string" || shot.description.trim().length === 0) {
        errors.push(`shots[${i}].description must be a non-empty string.`);
      }
      if (shot.transition !== undefined && typeof shot.transition !== "string") {
        errors.push(`shots[${i}].transition must be a string.`);
      }
    }
  }

  if (input.cuts !== undefined) {
    if (!Array.isArray(input.cuts)) {
      errors.push("cuts must be an array.");
    } else {
      for (let i = 0; i < input.cuts.length; i += 1) {
        const cut = input.cuts[i];
        if (!isPlainRecord(cut)) {
          errors.push(`cuts[${i}] must be an object.`);
          continue;
        }
        if (hasForbiddenPrototypeKey(cut)) {
          errors.push(`cuts[${i}] contains forbidden prototype key.`);
          continue;
        }
        for (const k of Object.keys(cut)) {
          if (!allowedCutKeys.has(k)) errors.push(`Unexpected property 'cuts[${i}].${k}'.`);
        }
        if (
          typeof cut.startSec !== "number" ||
          !Number.isFinite(cut.startSec) ||
          cut.startSec < 0
        ) {
          errors.push(`cuts[${i}].startSec must be a finite number >= 0.`);
        }
        if (typeof cut.endSec !== "number" || !Number.isFinite(cut.endSec) || cut.endSec < 0) {
          errors.push(`cuts[${i}].endSec must be a finite number >= 0.`);
        }
        if (
          typeof cut.startSec === "number" &&
          typeof cut.endSec === "number" &&
          Number.isFinite(cut.startSec) &&
          Number.isFinite(cut.endSec) &&
          cut.endSec < cut.startSec
        ) {
          errors.push(`cuts[${i}].endSec must be >= startSec.`);
        }
        if (typeof cut.reason !== "string" || cut.reason.trim().length === 0) {
          errors.push(`cuts[${i}].reason must be a non-empty string.`);
        }
      }
    }
  }

  if (input.audioTarget !== undefined) {
    if (!isPlainRecord(input.audioTarget)) {
      errors.push("audioTarget must be an object.");
    } else if (hasForbiddenPrototypeKey(input.audioTarget)) {
      errors.push("audioTarget contains forbidden prototype key.");
    } else {
      for (const k of Object.keys(input.audioTarget)) {
        if (!allowedAudioTargetKeys.has(k)) errors.push(`Unexpected property 'audioTarget.${k}'.`);
      }
      if (
        typeof input.audioTarget.lufs !== "number" ||
        !Number.isFinite(input.audioTarget.lufs) ||
        typeof input.audioTarget.truePeakDb !== "number" ||
        !Number.isFinite(input.audioTarget.truePeakDb)
      ) {
        errors.push("audioTarget must specify finite numeric lufs and truePeakDb.");
      }
    }
  }

  if (input.theme !== undefined) {
    if (!isPlainRecord(input.theme)) {
      errors.push("theme must be an object.");
    } else if (hasForbiddenPrototypeKey(input.theme)) {
      errors.push("theme contains forbidden prototype key.");
    } else {
      for (const k of Object.keys(input.theme)) {
        if (!allowedThemeKeys.has(k)) errors.push(`Unexpected property 'theme.${k}'.`);
        else if (input.theme[k] !== undefined && typeof input.theme[k] !== "string") {
          errors.push(`theme.${k} must be a string.`);
        }
      }
    }
  }

  return errors;
}

/** Strict runtime validation matching `schema/pack-cue-sheet.schema.json`. */
export function validateCueSheet(input: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainRecord(input)) {
    return ["Cue sheet must be a JSON object."];
  }
  if (hasNestedForbiddenPrototypeKey(input)) {
    return ["Cue sheet contains forbidden prototype key."];
  }

  const allowedRoot = new Set(["schemaVersion", "cues", "loudnessTarget", "gameAsset"]);
  for (const key of Object.keys(input)) {
    if (!allowedRoot.has(key)) errors.push(`Unexpected property '${key}'.`);
  }

  if (input.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");

  const allowedCueKeys = new Set(["id", "track", "startSec", "endSec", "notes"]);
  if (!Array.isArray(input.cues)) {
    errors.push("cues must be an array.");
  } else {
    for (let i = 0; i < input.cues.length; i += 1) {
      const cue = input.cues[i];
      if (!isPlainRecord(cue)) {
        errors.push(`cues[${i}] must be an object.`);
        continue;
      }
      if (hasForbiddenPrototypeKey(cue)) {
        errors.push(`cues[${i}] contains forbidden prototype key.`);
        continue;
      }
      for (const k of Object.keys(cue)) {
        if (!allowedCueKeys.has(k)) errors.push(`Unexpected property 'cues[${i}].${k}'.`);
      }
      if (typeof cue.id !== "string" || cue.id.trim().length === 0) {
        errors.push(`cues[${i}].id must be a non-empty string.`);
      }
      if (typeof cue.track !== "string" || !VALID_AUDIO_TRACKS.has(cue.track)) {
        errors.push(`cues[${i}].track must be one of bgm, sfx, vo, ambience, voiceover.`);
      }
      if (typeof cue.startSec !== "number" || !Number.isFinite(cue.startSec) || cue.startSec < 0) {
        errors.push(`cues[${i}].startSec must be a finite number >= 0.`);
      }
      if (typeof cue.endSec !== "number" || !Number.isFinite(cue.endSec) || cue.endSec < 0) {
        errors.push(`cues[${i}].endSec must be a finite number >= 0.`);
      }
      if (
        typeof cue.startSec === "number" &&
        typeof cue.endSec === "number" &&
        Number.isFinite(cue.startSec) &&
        Number.isFinite(cue.endSec) &&
        cue.endSec < cue.startSec
      ) {
        errors.push(`cues[${i}].endSec must be >= startSec.`);
      }
      if (typeof cue.notes !== "string") {
        errors.push(`cues[${i}].notes must be a string.`);
      }
    }
  }

  const allowedLoudnessKeys = new Set([
    "lufs",
    "truePeakDb",
    "sampleRateHz",
    "bitDepth",
    "masterFormat",
    "deliveryFormat",
  ]);
  if (!isPlainRecord(input.loudnessTarget)) {
    errors.push("loudnessTarget must be an object.");
  } else if (hasForbiddenPrototypeKey(input.loudnessTarget)) {
    errors.push("loudnessTarget contains forbidden prototype key.");
  } else {
    const lt = input.loudnessTarget;
    for (const k of Object.keys(lt)) {
      if (!allowedLoudnessKeys.has(k)) errors.push(`Unexpected property 'loudnessTarget.${k}'.`);
    }
    if (typeof lt.lufs !== "number" || !Number.isFinite(lt.lufs)) {
      errors.push("loudnessTarget.lufs must be a finite number.");
    }
    if (typeof lt.truePeakDb !== "number" || !Number.isFinite(lt.truePeakDb)) {
      errors.push("loudnessTarget.truePeakDb must be a finite number.");
    }
    if (
      typeof lt.sampleRateHz !== "number" ||
      !Number.isInteger(lt.sampleRateHz) ||
      lt.sampleRateHz <= 0
    ) {
      errors.push("loudnessTarget.sampleRateHz must be a positive integer.");
    }
    if (typeof lt.bitDepth !== "number" || !Number.isInteger(lt.bitDepth) || lt.bitDepth <= 0) {
      errors.push("loudnessTarget.bitDepth must be a positive integer.");
    }
    if (typeof lt.masterFormat !== "string" || lt.masterFormat.trim().length === 0) {
      errors.push("loudnessTarget.masterFormat must be a non-empty string.");
    }
    if (typeof lt.deliveryFormat !== "string" || lt.deliveryFormat.trim().length === 0) {
      errors.push("loudnessTarget.deliveryFormat must be a non-empty string.");
    }
  }

  if (input.gameAsset !== undefined) {
    if (!isPlainRecord(input.gameAsset)) {
      errors.push("gameAsset must be an object.");
    } else if (hasForbiddenPrototypeKey(input.gameAsset)) {
      errors.push("gameAsset contains forbidden prototype key.");
    } else {
      const ga = input.gameAsset;
      const allowedGa = new Set([
        "engineFolder",
        "stemCategory",
        "loopable",
        "bpm",
        "musicalKey",
        "fadeInMs",
        "fadeOutMs",
        "importNotes",
      ]);
      for (const k of Object.keys(ga)) {
        if (!allowedGa.has(k)) errors.push(`Unexpected property 'gameAsset.${k}'.`);
      }
      if (ga.engineFolder !== undefined && typeof ga.engineFolder !== "string") {
        errors.push("gameAsset.engineFolder must be a string.");
      }
      if (ga.musicalKey !== undefined && typeof ga.musicalKey !== "string") {
        errors.push("gameAsset.musicalKey must be a string.");
      }
      if (
        ga.importNotes !== undefined &&
        (!Array.isArray(ga.importNotes) || !ga.importNotes.every((n) => typeof n === "string"))
      ) {
        errors.push("gameAsset.importNotes must be an array of strings.");
      }
      if (
        ga.stemCategory !== undefined &&
        (typeof ga.stemCategory !== "string" || !VALID_GAME_STEMS.has(ga.stemCategory))
      ) {
        errors.push("gameAsset.stemCategory must be one of bgm, sfx, vo, ambience.");
      }
      if (ga.loopable !== undefined && typeof ga.loopable !== "boolean") {
        errors.push("gameAsset.loopable must be a boolean.");
      }
      if (
        ga.bpm !== undefined &&
        (typeof ga.bpm !== "number" || !Number.isFinite(ga.bpm) || ga.bpm <= 0)
      ) {
        errors.push("gameAsset.bpm must be a positive finite number.");
      }
      if (
        ga.fadeInMs !== undefined &&
        (typeof ga.fadeInMs !== "number" || !Number.isFinite(ga.fadeInMs) || ga.fadeInMs < 0)
      ) {
        errors.push("gameAsset.fadeInMs must be a finite number >= 0.");
      }
      if (
        ga.fadeOutMs !== undefined &&
        (typeof ga.fadeOutMs !== "number" || !Number.isFinite(ga.fadeOutMs) || ga.fadeOutMs < 0)
      ) {
        errors.push("gameAsset.fadeOutMs must be a finite number >= 0.");
      }
    }
  }

  return errors;
}

/** Strict runtime validation matching `schema/pack-licenses.schema.json`. */
export function validateLicenseManifest(input: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainRecord(input)) {
    return ["License manifest must be a JSON object."];
  }
  if (hasNestedForbiddenPrototypeKey(input)) {
    return ["License manifest contains forbidden prototype key."];
  }

  const allowedRoot = new Set(["schemaVersion", "approvalRequired", "entries"]);
  for (const key of Object.keys(input)) {
    if (!allowedRoot.has(key)) errors.push(`Unexpected property '${key}'.`);
  }

  if (input.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");
  if (input.approvalRequired !== true) errors.push("approvalRequired must be true.");

  const allowedEntryKeys = new Set(["assetPath", "source", "license", "attributionRequired"]);
  if (!Array.isArray(input.entries)) {
    errors.push("entries must be an array.");
  } else {
    for (let i = 0; i < input.entries.length; i += 1) {
      const entry = input.entries[i];
      if (!isPlainRecord(entry)) {
        errors.push(`entries[${i}] must be an object.`);
        continue;
      }
      if (hasForbiddenPrototypeKey(entry)) {
        errors.push(`entries[${i}] contains forbidden prototype key.`);
        continue;
      }
      for (const k of Object.keys(entry)) {
        if (!allowedEntryKeys.has(k)) errors.push(`Unexpected property 'entries[${i}].${k}'.`);
      }
      if (typeof entry.assetPath !== "string" || entry.assetPath.trim().length === 0) {
        errors.push(`entries[${i}].assetPath must be a non-empty string.`);
      } else if (!isSafeRelativeAssetPath(entry.assetPath)) {
        errors.push(
          `entries[${i}].assetPath must not escape workspace root or use backslashes/NUL.`,
        );
      }
      if (typeof entry.source !== "string" || entry.source.trim().length === 0) {
        errors.push(`entries[${i}].source must be a non-empty string.`);
      }
      if (typeof entry.license !== "string" || entry.license.trim().length === 0) {
        errors.push(`entries[${i}].license must be a non-empty string.`);
      }
      if (typeof entry.attributionRequired !== "boolean") {
        errors.push(`entries[${i}].attributionRequired must be a boolean.`);
      }
    }
  }

  return errors;
}

/** Strict runtime validation matching `schema/pack-3d-scene.schema.json`. */
export function validate3dSceneSpec(input: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainRecord(input)) {
    return ["Scene spec must be a JSON object."];
  }
  if (hasNestedForbiddenPrototypeKey(input)) {
    return ["Scene spec contains forbidden prototype key."];
  }

  const allowedRoot = new Set([
    "schemaVersion",
    "renderer",
    "units",
    "budget",
    "camera",
    "lights",
    "assets",
    "renderTarget",
    "approvalRequired",
  ]);
  for (const key of Object.keys(input)) {
    if (!allowedRoot.has(key)) errors.push(`Unexpected property '${key}'.`);
  }

  if (input.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");
  if (typeof input.renderer !== "string" || !VALID_3D_RENDERERS.has(input.renderer)) {
    errors.push("renderer must be 'blender', 'vork', or 'gltf-only'.");
  }
  if (typeof input.units !== "string" || !VALID_3D_UNITS.has(input.units)) {
    errors.push("units must be 'meters' or 'centimeters'.");
  }
  if (input.approvalRequired !== true) errors.push("approvalRequired must be true.");

  const allowedBudgetKeys = new Set(["maxTriangles", "maxTexturePx", "maxFileBytes"]);
  const allowedAssetKeys = new Set(["id", "path", "format"]);
  const allowedLightKeys = new Set(["id", "type", "intensity"]);
  const allowedCameraKeys = new Set(["fov", "position"]);
  const allowedRenderTargetKeys = new Set(["width", "height", "mode"]);

  if (!isPlainRecord(input.budget)) {
    errors.push("budget must be an object.");
  } else if (hasForbiddenPrototypeKey(input.budget)) {
    errors.push("budget contains forbidden prototype key.");
  } else {
    const budget = input.budget;
    for (const k of Object.keys(budget)) {
      if (!allowedBudgetKeys.has(k)) errors.push(`Unexpected property 'budget.${k}'.`);
    }
    if (
      typeof budget.maxTriangles !== "number" ||
      !Number.isInteger(budget.maxTriangles) ||
      budget.maxTriangles < 1
    ) {
      errors.push("budget.maxTriangles must be an integer >= 1.");
    }
    if (
      typeof budget.maxTexturePx !== "number" ||
      !Number.isInteger(budget.maxTexturePx) ||
      budget.maxTexturePx < 64
    ) {
      errors.push("budget.maxTexturePx must be an integer >= 64.");
    }
    if (
      typeof budget.maxFileBytes !== "number" ||
      !Number.isInteger(budget.maxFileBytes) ||
      budget.maxFileBytes < 1024
    ) {
      errors.push("budget.maxFileBytes must be an integer >= 1024.");
    }
  }

  if (input.camera !== undefined) {
    if (!isPlainRecord(input.camera)) {
      errors.push("camera must be an object.");
    } else if (hasForbiddenPrototypeKey(input.camera)) {
      errors.push("camera contains forbidden prototype key.");
    } else {
      const cam = input.camera;
      for (const k of Object.keys(cam)) {
        if (!allowedCameraKeys.has(k)) errors.push(`Unexpected property 'camera.${k}'.`);
      }
      if (
        cam.fov !== undefined &&
        (typeof cam.fov !== "number" || !Number.isFinite(cam.fov) || cam.fov <= 0 || cam.fov > 170)
      ) {
        errors.push("camera.fov must be a finite number in (0, 170].");
      }
      if (
        cam.position !== undefined &&
        (!Array.isArray(cam.position) ||
          cam.position.length !== 3 ||
          !cam.position.every((n) => typeof n === "number" && Number.isFinite(n)))
      ) {
        errors.push("camera.position must be an array of 3 finite numbers.");
      }
    }
  }

  if (input.renderTarget !== undefined) {
    if (!isPlainRecord(input.renderTarget)) {
      errors.push("renderTarget must be an object.");
    } else if (hasForbiddenPrototypeKey(input.renderTarget)) {
      errors.push("renderTarget contains forbidden prototype key.");
    } else {
      const rt = input.renderTarget;
      for (const k of Object.keys(rt)) {
        if (!allowedRenderTargetKeys.has(k)) {
          errors.push(`Unexpected property 'renderTarget.${k}'.`);
        }
      }
      if (
        rt.width !== undefined &&
        (typeof rt.width !== "number" || !Number.isInteger(rt.width) || rt.width < 64)
      ) {
        errors.push("renderTarget.width must be an integer >= 64.");
      }
      if (
        rt.height !== undefined &&
        (typeof rt.height !== "number" || !Number.isInteger(rt.height) || rt.height < 64)
      ) {
        errors.push("renderTarget.height must be an integer >= 64.");
      }
      if (rt.mode !== undefined && rt.mode !== "gpu" && rt.mode !== "cpu-fallback") {
        errors.push("renderTarget.mode must be 'gpu' or 'cpu-fallback'.");
      }
    }
  }

  if (!Array.isArray(input.assets)) {
    errors.push("assets must be an array.");
  } else {
    for (let i = 0; i < input.assets.length; i += 1) {
      const a = input.assets[i];
      if (!isPlainRecord(a)) {
        errors.push(`assets[${i}] must be an object.`);
        continue;
      }
      if (hasForbiddenPrototypeKey(a)) {
        errors.push(`assets[${i}] contains forbidden prototype key.`);
        continue;
      }
      for (const k of Object.keys(a)) {
        if (!allowedAssetKeys.has(k)) errors.push(`Unexpected property 'assets[${i}].${k}'.`);
      }
      if (typeof a.id !== "string" || a.id.trim().length === 0) {
        errors.push(`assets[${i}].id must be a non-empty string.`);
      }
      if (typeof a.path !== "string" || a.path.trim().length === 0) {
        errors.push(`assets[${i}].path must be a non-empty string.`);
      } else if (!isSafeRelativeAssetPath(a.path)) {
        errors.push(`assets[${i}].path must not contain path traversal ('..').`);
      }
      if (typeof a.format !== "string" || !VALID_3D_FORMATS.has(a.format)) {
        errors.push(`assets[${i}].format must be one of gltf, glb, usd, obj, fbx.`);
      }
    }
  }

  if (input.lights !== undefined) {
    if (!Array.isArray(input.lights)) {
      errors.push("lights must be an array.");
    } else {
      for (let i = 0; i < input.lights.length; i += 1) {
        const l = input.lights[i];
        if (!isPlainRecord(l)) {
          errors.push(`lights[${i}] must be an object.`);
          continue;
        }
        if (hasForbiddenPrototypeKey(l)) {
          errors.push(`lights[${i}] contains forbidden prototype key.`);
          continue;
        }
        for (const k of Object.keys(l)) {
          if (!allowedLightKeys.has(k)) errors.push(`Unexpected property 'lights[${i}].${k}'.`);
        }
        if (
          typeof l.id !== "string" ||
          l.id.trim().length === 0 ||
          typeof l.type !== "string" ||
          !VALID_3D_LIGHTS.has(l.type) ||
          typeof l.intensity !== "number" ||
          !Number.isFinite(l.intensity) ||
          l.intensity < 0
        ) {
          errors.push(`lights[${i}] is invalid.`);
        }
      }
    }
  }

  return errors;
}

/** Deterministic static audit of a 3D scene specification against export budgets. */
export function audit3dBudget(input: unknown): Scene3dAuditReport {
  const errors = validate3dSceneSpec(input);
  const findings: Scene3dAuditFinding[] = errors.map((message) => ({
    severity: "error",
    code: "SCENE_3D_SCHEMA_INVALID",
    message,
  }));
  if (errors.length > 0) {
    return { verdict: "Fail", errors, findings };
  }

  const spec = input as {
    budget: { maxTriangles: number; maxTexturePx: number; maxFileBytes: number };
    lights?: unknown[];
    camera?: unknown;
  };
  if (spec.budget.maxTriangles > 150_000) {
    findings.push({
      severity: "warn",
      code: "SCENE_3D_HIGH_POLY_BUDGET",
      message: `maxTriangles (${spec.budget.maxTriangles}) exceeds recommended real-time ceiling (150,000).`,
    });
  }
  if (spec.budget.maxTexturePx > 4096) {
    findings.push({
      severity: "warn",
      code: "SCENE_3D_HIGH_TEX_BUDGET",
      message: `maxTexturePx (${spec.budget.maxTexturePx}) exceeds 4096px; consider KTX2/2K atlasing.`,
    });
  }
  if (!spec.lights || spec.lights.length === 0) {
    findings.push({
      severity: "info",
      code: "SCENE_3D_NO_LIGHTS",
      message: "No explicit lights declared; viewer will fall back to default lighting.",
    });
  }
  if (!spec.camera) {
    findings.push({
      severity: "info",
      code: "SCENE_3D_NO_CAMERA",
      message: "No camera declared; turntable/preview framing may vary across tools.",
    });
  }

  const hasWarn = findings.some((f) => f.severity === "warn");
  return { verdict: hasWarn ? "Warn" : "Pass", errors: [], findings };
}

/** Classify canonical Zealakit artifact manifests without misfiring on generic JSON configs. */
export function detectArtifactManifestKind(
  filePath: string,
  parsed?: unknown,
): ArtifactManifestKind | null {
  const norm = filePath.replace(/\\/g, "/");
  const base = norm.slice(norm.lastIndexOf("/") + 1).toLowerCase();
  if (base === "storyboard.json") return "storyboard";
  if (base === "cue-sheet.json") return "cue-sheet";
  if (base === "licenses.json") return "licenses";
  if (base === "scene-spec.json" || base === "3d-scene.json" || /^scene-.+\.json$/.test(base)) {
    return "3d-scene";
  }
  if (
    base !== "package.json" &&
    base !== "tsconfig.json" &&
    base !== "zealakit.json" &&
    isPlainRecord(parsed) &&
    typeof parsed.renderer === "string" &&
    VALID_3D_RENDERERS.has(parsed.renderer) &&
    "units" in parsed &&
    "budget" in parsed &&
    "assets" in parsed
  ) {
    return "3d-scene";
  }
  return null;
}

export {
  isProductArtifactPath,
  parseProductArtifactRegistry,
  PRODUCT_ARTIFACT_ID,
  productArtifactDigest,
  type ProductArtifact,
} from "./product.js";
