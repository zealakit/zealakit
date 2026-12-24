/**
 * Minimal pure INI-style parser for Godot 4 `project.godot` files.
 * Zero child processes, zero network access, strictly read-only.
 */
export type ParsedProjectGodot = {
  configVersion?: number;
  name?: string;
  mainScene?: string;
  features: string[];
  renderer?: string;
  autoloads: string[];
  enabledPlugins: string[];
};

function extractSection(source: string, sectionName: string): string | undefined {
  const escaped = sectionName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `^\\s*\\[\\s*${escaped}\\s*\\][^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
    "m",
  );
  return re.exec(source)?.[1];
}

function parsePackedStrings(value: string): string[] {
  const out: string[] = [];
  const re = /"([^"]+)"/g;
  let match: RegExpExecArray | null = re.exec(value);
  while (match !== null) {
    if (match[1]) out.push(match[1]);
    match = re.exec(value);
  }
  return out;
}

export function parseProjectGodot(source: string): ParsedProjectGodot {
  const versionMatch = /^\s*config_version\s*=\s*(\d+)\b/m.exec(source);
  const configVersion = versionMatch?.[1] ? Number.parseInt(versionMatch[1], 10) : undefined;

  const appSection = extractSection(source, "application");
  const name = appSection ? /^\s*config\/name\s*=\s*"([^"]+)"/m.exec(appSection)?.[1] : undefined;
  const mainScene = appSection
    ? /^\s*run\/main_scene\s*=\s*"([^"]+)"/m.exec(appSection)?.[1]
    : undefined;
  const featuresRaw = appSection
    ? /^\s*config\/features\s*=\s*PackedStringArray\(([^)]*)\)/m.exec(appSection)?.[1]
    : undefined;
  const features = featuresRaw ? parsePackedStrings(featuresRaw) : [];

  const renderingSection = extractSection(source, "rendering");
  const renderer = renderingSection
    ? /^\s*renderer\/rendering_method\s*=\s*"([^"]+)"/m.exec(renderingSection)?.[1]
    : undefined;

  const autoloadSection = extractSection(source, "autoload");
  const autoloads = autoloadSection
    ? autoloadSection
        .split(/\r?\n/)
        .map((line) => /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1])
        .filter((item): item is string => Boolean(item))
    : [];

  const pluginsSection = extractSection(source, "editor_plugins");
  const pluginsRaw = pluginsSection
    ? /^\s*enabled\s*=\s*PackedStringArray\(([^)]*)\)/m.exec(pluginsSection)?.[1]
    : undefined;
  const enabledPlugins = pluginsRaw ? parsePackedStrings(pluginsRaw) : [];

  return {
    configVersion,
    name,
    mainScene,
    features,
    renderer,
    autoloads,
    enabledPlugins,
  };
}
