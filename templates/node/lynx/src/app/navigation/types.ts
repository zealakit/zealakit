import type { AppRoute } from "@/lib/constants";

export type ScreenEntry = {
  route: AppRoute;
  params?: Record<string, string>;
};
