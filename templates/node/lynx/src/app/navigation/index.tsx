import { useState } from "@lynx-js/react";

import { HomeScreen } from "@/app/features/home";
import { CONSTANTS, type AppRoute } from "@/lib/constants";

export function AppNavigator() {
  const [route] = useState<AppRoute>(CONSTANTS.ROUTES.HOME);

  if (route === CONSTANTS.ROUTES.HOME) {
    return <HomeScreen />;
  }
  return <HomeScreen />;
}
