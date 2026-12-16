/**
 * UI libraries for client/hybrid/mobile templates (React, Vue, Svelte, React Native).
 * Server / infrastructure templates omit `uiFramework`.
 */
export const UI_FRAMEWORKS = ["react", "vue", "svelte", "react-native"] as const;

export type UiFramework = (typeof UI_FRAMEWORKS)[number];
