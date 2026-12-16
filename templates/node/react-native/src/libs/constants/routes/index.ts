export const ROUTES = {
  HOME: "Home",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
