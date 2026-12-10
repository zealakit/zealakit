export type AppContainer = Record<string, never>;

/**
 * Composition root — the only place that knows concrete adapters.
 * ORM recipes may import persistence factories here.
 */
export function createContainer(): AppContainer {
  return {};
}
