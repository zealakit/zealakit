import { initWindow, runGame } from "@bloomengine/engine";
import { createL10n, type L10nManifest, type LocaleCatalog } from "./core/l10n/index.js";
import {
  createBloomStoragePort,
  detectPreferredLocales,
  loadBloomJsonFile,
} from "./engine/l10n-adapter.js";
import { renderFrame } from "./engine/renderer.js";
import { advanceGameState, createInitialState } from "./sim/game-state.js";

const WIDTH = 800;
const HEIGHT = 600;

const DEFAULT_MANIFEST: L10nManifest = {
  schemaVersion: 1,
  defaultLocale: "en-US",
  supportedLocales: ["en-US"],
  fallbackChains: { "vi-VN": ["vi", "en-US"] },
  separateAudioLocale: true,
  text: { format: "json", dir: "locales", requiredKeys: ["ui.title", "hud.tick"] },
};

const DEFAULT_CATALOG: LocaleCatalog = {
  "ui.title": "Bloom Starter",
  "hud.tick": { one: "Tick: {count}", other: "Ticks: {count}" },
};

const manifest = loadBloomJsonFile<L10nManifest>("locales/l10n.json") ?? DEFAULT_MANIFEST;
const textDir = manifest.text.dir.replace(/\/+$/, "");
const catalogs: Record<string, LocaleCatalog> = {};
for (const locale of manifest.supportedLocales) {
  const loaded = loadBloomJsonFile<LocaleCatalog>(`${textDir}/${locale}.json`);
  if (loaded) catalogs[locale] = loaded;
}
if (!Object.hasOwn(catalogs, manifest.defaultLocale)) {
  catalogs[manifest.defaultLocale] = DEFAULT_CATALOG;
}

const l10n = createL10n({
  manifest,
  catalogs,
  storage: createBloomStoragePort(),
  preferredLocales: detectPreferredLocales(),
});

let state = createInitialState(WIDTH, HEIGHT);

initWindow(WIDTH, HEIGHT, l10n.t("ui.title"));
runGame((dt: number) => {
  state = advanceGameState(state, dt);
  renderFrame(state, l10n);
});
