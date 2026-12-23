import type { CatalogEntityKind, CatalogRuntimeTarget } from "@zealakit/core/ecosystem";

export type CuratedPackageMeta = {
  family: string;
  kind: CatalogEntityKind;
  recipeId?: string;
  whenToUse: string;
  ssrSafe: boolean;
  frameworks: readonly CatalogRuntimeTarget[];
  keywords?: readonly string[];
  subpathDescriptions?: Record<string, string>;
};

export const ECOSYSTEM_FAMILIES = [
  "ui-engine",
  "rn-foundation",
  "overlay",
  "disclosure",
  "notice",
  "omniselect",
  "pattern-input",
  "chrono",
  "treeview",
  "progress",
  "toggle",
  "datagrid",
  "quill",
  "media",
  "pdf",
  "css-doctor",
] as const;

export type EcosystemFamily = (typeof ECOSYSTEM_FAMILIES)[number];

const WEB_ADAPTER_TARGETS: Record<string, readonly CatalogRuntimeTarget[]> = {
  react: ["react"],
  vue: ["vue"],
  svelte: ["svelte"],
  vanilla: ["vanilla"],
};

function defaultAdapterFrameworks(pkgName: string): readonly CatalogRuntimeTarget[] {
  if (pkgName.endsWith("-react")) return WEB_ADAPTER_TARGETS.react!;
  if (pkgName.endsWith("-vue")) return WEB_ADAPTER_TARGETS.vue!;
  if (pkgName.endsWith("-svelte")) return WEB_ADAPTER_TARGETS.svelte!;
  if (pkgName.endsWith("-vanilla")) return WEB_ADAPTER_TARGETS.vanilla!;
  return ["react", "vue", "svelte", "vanilla"];
}

function quillPluginMeta(pkgName: string): CuratedPackageMeta {
  const short = pkgName.replace("@zealakit/quill-plugin-", "");
  const pluginNotes: Record<string, { use: string; kw?: string[] }> = {
    alignment: { use: "Block text alignment (left, center, right, justify)." },
    audio: { use: "Embed audio blocks inside rich-text documents.", kw: ["media", "audio"] },
    autolink: { use: "Auto-link typed or pasted URLs (requires quill-plugin-link)." },
    "basic-styles": { use: "Bold, italic, underline, strike, and inline code marks." },
    "block-quote": { use: "Blockquote wrapping and lifting commands." },
    clipboard: { use: "Sanitized copy, cut, and paste pipeline." },
    "code-block": { use: "Fenced code blocks with language metadata.", kw: ["code", "syntax"] },
    composer: {
      use: "Compact AI chatbox / prompt composer mode with submit & attachments.",
      kw: ["chat", "composer", "ai"],
    },
    datagrid: {
      use: "Embed @zealakit/datagrid tables directly inside Quill documents.",
      kw: ["table", "datagrid", "embed"],
    },
    font: { use: "Text color and highlight mark formatting." },
    heading: { use: "Heading blocks H1-H6 with keyboard shortcuts." },
    history: { use: "Undo and redo transaction history." },
    "horizontal-line": { use: "Horizontal rule divider block." },
    image: { use: "Image embed blocks with upload pipeline hooks.", kw: ["image", "media"] },
    indent: { use: "Block indentation controls." },
    link: { use: "Validated hyperlinks and popover helper state." },
    list: { use: "Nested bullet and ordered list blocks." },
    mdx: {
      use: "Non-executing bidirectional MDX parser and serializer for Quill documents.",
      kw: ["mdx", "markdown"],
    },
    "merge-field": { use: "Inline template merge-field tokens / variables." },
    paragraph: { use: "Core paragraph and hard-break block nodes." },
    pdf: {
      use: "PDF import/export and page preview embeds backed by @zealakit/pdf.",
      kw: ["pdf", "embed"],
    },
    placeholder: { use: "Empty-document placeholder text attribute." },
    "remove-format": { use: "Clear inline formatting marks from the active selection." },
    "slash-menu": { use: "Slash command (/) menu trigger and filtering state." },
    "task-list": { use: "Interactive checkbox task-list blocks." },
    video: { use: "Video embed blocks inside Quill documents.", kw: ["video", "media"] },
  };
  const info = pluginNotes[short] ?? { use: `Optional Quill plugin (${short}).` };
  return {
    family: "quill",
    kind: "plugin",
    recipeId: "zealakit-quill",
    whenToUse: info.use,
    ssrSafe: true,
    frameworks: ["react", "vue", "svelte", "vanilla"],
    keywords: ["quill", "plugin", short, ...(info.kw ?? [])],
  };
}

const EXPLICIT_META: Record<string, CuratedPackageMeta> = {
  "@zealakit/ui-engine": {
    family: "ui-engine",
    kind: "core",
    recipeId: "zealakit-ui-engine",
    whenToUse:
      "Shared page-wide runtime kernel required as a peer by Zealakit interactive UI primitives.",
    ssrSafe: true,
    frameworks: ["react", "vue", "svelte", "vanilla"],
    keywords: [
      "ui-engine",
      "layers",
      "focus",
      "position",
      "floating",
      "drag",
      "presence",
      "scroll-lock",
    ],
    subpathDescriptions: {
      ".": "Core runtime registry, layers, focus scopes, and id utilities.",
      "./announcer": "Shared ARIA live-region announcer.",
      "./clipboard": "Safe clipboard read/write helpers.",
      "./drag": "Pointer drag state machine utilities.",
      "./floating": "Floating layer positioning and auto-update.",
      "./id": "SSR-safe deterministic element IDs.",
      "./keyboard": "Keyboard navigation and roving tabindex helpers.",
      "./pointer": "Outside-press and pointer dismissal helpers.",
      "./position": "Pure geometry and collision positioning math.",
      "./presence": "Exit-animation mount presence helper.",
      "./scroll-lock": "Reference-counted modal body scroll locking.",
    },
  },
  "@zealakit/rn-foundation": {
    family: "rn-foundation",
    kind: "core",
    recipeId: "zealakit-rn-foundation",
    whenToUse: "Zero-UI runtime primitives and typed WebView bridge for React Native / Expo apps.",
    ssrSafe: false,
    frameworks: ["react-native"],
    keywords: ["react-native", "expo", "webview", "overlay", "keyboard", "mobile"],
  },
  "@zealakit/quill": {
    family: "quill",
    kind: "core",
    recipeId: "zealakit-quill",
    whenToUse:
      "Headless rich-text editor core (use zealakit-quill-viewer for read-only rendering).",
    ssrSafe: true,
    frameworks: ["react", "vue", "svelte", "vanilla"],
    keywords: ["editor", "rich-text", "quill", "schema", "transactions"],
  },
  "@zealakit/quill-viewer": {
    family: "quill",
    kind: "viewer",
    recipeId: "zealakit-quill-viewer",
    whenToUse:
      "SSR-safe read-only viewer for Quill JSON, Markdown, and safe MDX with zero ui-engine dependency.",
    ssrSafe: true,
    frameworks: ["vanilla", "node"],
    keywords: ["viewer", "markdown", "mdx", "read-only", "ssr", "shiki", "quill"],
    subpathDescriptions: {
      ".": "Framework-agnostic parser and Vanilla DOM viewer.",
      "./styles.css": "Optional base typography and code-block stylesheet.",
    },
  },
  "@zealakit/quill-viewer-react": {
    family: "quill",
    kind: "viewer",
    recipeId: "zealakit-quill-viewer",
    whenToUse:
      "SSR-safe React component for read-only Quill/Markdown/MDX rendering (no ui-engine).",
    ssrSafe: true,
    frameworks: ["react"],
    keywords: ["viewer", "react", "markdown", "mdx", "read-only", "ssr", "shiki", "quill"],
  },
  "@zealakit/quill-viewer-vue": {
    family: "quill",
    kind: "viewer",
    recipeId: "zealakit-quill-viewer",
    whenToUse:
      "SSR-safe Vue 3 component for read-only Quill/Markdown/MDX rendering (no ui-engine).",
    ssrSafe: true,
    frameworks: ["vue"],
    keywords: ["viewer", "vue", "markdown", "mdx", "read-only", "ssr", "shiki", "quill"],
  },
  "@zealakit/quill-viewer-svelte": {
    family: "quill",
    kind: "viewer",
    recipeId: "zealakit-quill-viewer",
    whenToUse:
      "SSR-safe Svelte 5 component for read-only Quill/Markdown/MDX rendering (no ui-engine).",
    ssrSafe: true,
    frameworks: ["svelte"],
    keywords: ["viewer", "svelte", "markdown", "mdx", "read-only", "ssr", "shiki", "quill"],
  },
  "@zealakit/media-image": {
    family: "media",
    kind: "core",
    recipeId: "zealakit-media",
    whenToUse: "Rust/Wasm image resize, crop, AI optimization, PII redaction, and ThumbHash.",
    ssrSafe: true,
    frameworks: ["vanilla", "node", "edge"],
    keywords: ["media", "image", "wasm", "resize", "compress"],
  },
  "@zealakit/media-video": {
    family: "media",
    kind: "core",
    recipeId: "zealakit-media",
    whenToUse: "Rust/Wasm video probing, keyframe trimming, splicing, frames, and subtitles.",
    ssrSafe: true,
    frameworks: ["vanilla", "node", "edge"],
    keywords: ["media", "video", "wasm", "subtitle", "trim"],
  },
  "@zealakit/media-audio": {
    family: "media",
    kind: "core",
    recipeId: "zealakit-media",
    whenToUse: "Rust/Wasm audio decoding, EBU R128 loudness, silence trim, and STT chunking.",
    ssrSafe: true,
    frameworks: ["vanilla", "node", "edge"],
    keywords: ["media", "audio", "wasm", "loudness", "stt"],
  },
  "@zealakit/pdf": {
    family: "pdf",
    kind: "core",
    recipeId: "zealakit-pdf",
    whenToUse:
      "Standalone dual-Wasm PDF engine for parsing, extraction, generation, MDX, and rasterization.",
    ssrSafe: true,
    frameworks: ["vanilla", "node", "edge"],
    keywords: ["pdf", "wasm", "mdx", "render", "extract"],
  },
  "@zealakit/css-doctor-cli": {
    family: "css-doctor",
    kind: "cli",
    recipeId: "zealakit-css-doctor",
    whenToUse: "Zero-config CLI for CSS diagnostics, Health Score, baseline gates, and autofix.",
    ssrSafe: true,
    frameworks: ["node"],
    keywords: ["css", "diagnostics", "cli", "lint"],
  },
  "@zealakit/css-doctor-gui": {
    family: "css-doctor",
    kind: "tool",
    recipeId: "zealakit-css-doctor",
    whenToUse: "Optional local web dashboard for inspecting CSS Doctor reports.",
    ssrSafe: false,
    frameworks: ["node"],
    keywords: ["css", "gui", "dashboard"],
  },
  "@zealakit/css-doctor-binding": {
    family: "css-doctor",
    kind: "core",
    recipeId: "zealakit-css-doctor",
    whenToUse: "Prebuilt native LightningCSS/NAPI-RS binary binding for css-doctor.",
    ssrSafe: true,
    frameworks: ["node"],
    keywords: ["css", "binding", "native", "rust"],
  },
};

const FAMILY_NOTES: Record<
  EcosystemFamily,
  { recipeId: string; coreUse: string; adapterUse: string; kw?: string[] }
> = {
  "ui-engine": {
    recipeId: "zealakit-ui-engine",
    coreUse: "Shared UI runtime kernel.",
    adapterUse: "UI engine adapter.",
  },
  "rn-foundation": {
    recipeId: "zealakit-rn-foundation",
    coreUse: "React Native runtime foundation.",
    adapterUse: "RN adapter.",
  },
  overlay: {
    recipeId: "zealakit-overlay",
    coreUse: "Headless Popover, Tooltip, Dialog, and ContextMenu state machine.",
    adapterUse: "Framework adapter for headless Popover, Tooltip, Dialog, and ContextMenu.",
    kw: ["dialog", "modal", "sheet", "drawer", "popover", "tooltip", "context-menu"],
  },
  disclosure: {
    recipeId: "zealakit-disclosure",
    coreUse: "Headless Collapsible and Accordion primitives with height motion.",
    adapterUse: "Framework adapter for headless Collapsible and Accordion.",
    kw: ["accordion", "collapsible", "disclosure"],
  },
  notice: {
    recipeId: "zealakit-notice",
    coreUse: "Headless Toast, Alert, Banner, and live-region announcer store.",
    adapterUse: "Framework adapter for headless Toast, Alert, and Banner.",
    kw: ["toast", "alert", "banner", "notification"],
  },
  omniselect: {
    recipeId: "zealakit-omniselect",
    coreUse: "Headless Select and Combobox kernel with filtering and keyboard navigation.",
    adapterUse: "Framework adapter for headless Select and Combobox.",
    kw: ["select", "combobox", "autocomplete", "dropdown"],
  },
  "pattern-input": {
    recipeId: "zealakit-pattern-input",
    coreUse: "Headless Number, Masked, and OTP/Pin input logic.",
    adapterUse: "Framework adapter for headless Number, Masked, and OTP inputs.",
    kw: ["otp", "pin", "mask", "number", "currency"],
  },
  chrono: {
    recipeId: "zealakit-chrono",
    coreUse: "Headless Calendar, Date, Time, and DateTime primitives with availability rules.",
    adapterUse: "Framework adapter for Chrono calendar and date/time components.",
    kw: ["calendar", "date", "time", "datetime", "picker", "schedule"],
  },
  treeview: {
    recipeId: "zealakit-treeview",
    coreUse: "Headless hierarchical tree model with selection, tri-state checks, and DnD.",
    adapterUse: "Framework adapter for headless TreeView.",
    kw: ["tree", "treeview", "hierarchy"],
  },
  progress: {
    recipeId: "zealakit-progress",
    coreUse: "Headless ProgressBar, ProgressCircle, and Stepper primitives.",
    adapterUse: "Framework adapter for headless ProgressBar, ProgressCircle, and Stepper.",
    kw: ["progress", "stepper", "spinner"],
  },
  toggle: {
    recipeId: "zealakit-toggle",
    coreUse: "Headless Switch, ToggleButton, and ToggleGroup primitives.",
    adapterUse: "Framework adapter for headless Switch, ToggleButton, and ToggleGroup.",
    kw: ["switch", "toggle", "toggle-button", "toggle-group"],
  },
  datagrid: {
    recipeId: "zealakit-datagrid",
    coreUse: "Standalone headless spreadsheet-capable data grid core (no ui-engine required).",
    adapterUse: "Framework adapter for virtualized headless DataGrid components.",
    kw: ["datagrid", "table", "grid", "spreadsheet"],
  },
  quill: {
    recipeId: "zealakit-quill",
    coreUse: "Headless rich-text editor core.",
    adapterUse: "Framework adapter for the headless Quill rich-text editor (requires ui-engine).",
    kw: ["editor", "rich-text", "quill"],
  },
  media: {
    recipeId: "zealakit-media",
    coreUse: "Rust/Wasm media processing toolkit.",
    adapterUse: "Media runtime package.",
    kw: ["media", "wasm"],
  },
  pdf: {
    recipeId: "zealakit-pdf",
    coreUse: "Rust/Wasm PDF engine.",
    adapterUse: "View-only headless PDF viewer adapter.",
    kw: ["pdf", "viewer"],
  },
  "css-doctor": {
    recipeId: "zealakit-css-doctor",
    coreUse: "CSS diagnostics and chunk-splitting engine.",
    adapterUse: "Bundler/framework integration plugin for css-doctor.",
    kw: ["css", "plugin", "diagnostics"],
  },
};

export function resolveCuratedMeta(family: EcosystemFamily, pkgName: string): CuratedPackageMeta {
  const explicit = EXPLICIT_META[pkgName];
  if (explicit) return explicit;
  if (pkgName.startsWith("@zealakit/quill-plugin-")) {
    return quillPluginMeta(pkgName);
  }
  const info = FAMILY_NOTES[family];
  const isCore = pkgName === `@zealakit/${family}`;
  if (family === "css-doctor") {
    const tool = pkgName.replace("@zealakit/css-doctor-", "");
    return {
      family,
      kind: "plugin",
      recipeId: info.recipeId,
      whenToUse: `${info.adapterUse} (${tool}).`,
      ssrSafe: true,
      frameworks: ["node"],
      keywords: [...(info.kw ?? []), tool],
    };
  }
  const isPicker = pkgName.startsWith("@zealakit/chrono-picker-");
  return {
    family,
    kind: isCore ? "core" : "adapter",
    recipeId: info.recipeId,
    whenToUse: isPicker
      ? "Optional Chrono Date/Time/Range popup picker built directly on @zealakit/ui-engine."
      : isCore
        ? info.coreUse
        : info.adapterUse,
    ssrSafe: true,
    frameworks: isCore ? ["react", "vue", "svelte", "vanilla"] : defaultAdapterFrameworks(pkgName),
    ...(info.kw ? { keywords: [...info.kw] } : {}),
  };
}
