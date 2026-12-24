export type FontSpec = {
  path: string;
  sizeScale: number;
  lineHeightScale: number;
  rtl: boolean;
};

export type FontRegistry = Record<string, FontSpec>;

export const DEFAULT_FONT_SPEC: FontSpec = {
  path: "",
  sizeScale: 1,
  lineHeightScale: 1.25,
  rtl: false,
};

/**
 * Resolve a single concrete font specification for the active locale without
 * assuming a native Font.fallbacks array inside Bloom Engine.
 */
export function resolveFontSpec(
  fallbackChain: readonly string[],
  registry: FontRegistry | undefined,
): FontSpec {
  if (!registry) return DEFAULT_FONT_SPEC;
  for (const tag of fallbackChain) {
    if (Object.hasOwn(registry, tag) && registry[tag]) return registry[tag];
    const normalized = tag.replace(/_/g, "-");
    if (Object.hasOwn(registry, normalized) && registry[normalized]) return registry[normalized];
  }
  return Object.hasOwn(registry, "default") && registry.default
    ? registry.default
    : DEFAULT_FONT_SPEC;
}
