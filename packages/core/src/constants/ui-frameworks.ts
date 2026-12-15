/**
 * UI libraries for client/hybrid/mobile templates (React, Vue, Svelte, React Native, Lynx).
 * Server / infrastructure templates omit `uiFramework`.
 */
export const UI_FRAMEWORKS = ["react", "vue", "svelte", "react-native", "lynx"] as const;

export type UiFramework = (typeof UI_FRAMEWORKS)[number];
