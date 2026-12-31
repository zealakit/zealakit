const CHART_RECIPE_IDS = ["tanstack-charts", "unovis"] as const;

type NativeChartUiKit = {
  readonly id: string;
  readonly label: string;
  readonly nativeCharts: string;
};

const UI_KITS_WITH_NATIVE_CHARTS: readonly NativeChartUiKit[] = [
  { id: "shadcn-ui", label: "shadcn/ui", nativeCharts: "shadcn/ui Charts (Recharts)" },
  { id: "shadcn-vue", label: "shadcn-vue", nativeCharts: "shadcn-vue Charts (Unovis registry)" },
  { id: "antd", label: "Ant Design", nativeCharts: "Ant Design Charts (@ant-design/plots)" },
  { id: "mui", label: "MUI", nativeCharts: "MUI X-Charts (@mui/x-charts)" },
  { id: "nuxt-ui", label: "Nuxt UI", nativeCharts: "Nuxt Charts" },
];

/**
 * Return non-blocking advisory warnings when charting recipes are paired with
 * UI kits that already ship their own official charting stack.
 */
export function visualizationUiKitWarnings(recipeIds: readonly string[]): string[] {
  const selected = new Set(recipeIds);
  const selectedCharts = CHART_RECIPE_IDS.filter((id) => selected.has(id));
  if (selectedCharts.length === 0) return [];

  const matchedKits = UI_KITS_WITH_NATIVE_CHARTS.filter((kit) => selected.has(kit.id));
  if (matchedKits.length === 0) return [];

  const warnings: string[] = [];

  for (const kit of matchedKits) {
    if (kit.id === "shadcn-vue") {
      if (selected.has("unovis")) {
        warnings.push(
          "shadcn-vue's official chart registry already wraps Unovis (@unovis/vue) with your theme tokens. Prefer shadcn-vue chart components for standard XY/Donut charts; keep standalone 'unovis' only for specialized visuals outside that registry (Sankey, Chord, TopoJSON Maps, Network graphs) or custom wrappers.",
        );
      }
      if (selected.has("tanstack-charts")) {
        warnings.push(
          `Project uses ${kit.label} (native: ${kit.nativeCharts}). Prefer its official chart solution to preserve theme consistency and avoid duplicate visualization engines; keep 'tanstack-charts' only when cross-framework consistency, headless/custom UI styling, or Canvas 2D density is required.`,
        );
      }
      continue;
    }

    warnings.push(
      `Project uses ${kit.label} (native: ${kit.nativeCharts}). Check the official ${kit.label} chart docs first to preserve theme consistency and avoid duplicate dependencies; keep ${selectedCharts.map((id) => `'${id}'`).join(", ")} only for cross-framework consistency, headless/custom UI styling, or visuals exceeding native capabilities.`,
    );
  }

  return warnings;
}
