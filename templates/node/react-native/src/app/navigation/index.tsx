import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { HomeScreen } from "@/app/features/home";
import { CONSTANTS } from "@/libs/constants";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName={CONSTANTS.ROUTES.HOME}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name={CONSTANTS.ROUTES.HOME} component={HomeScreen} />
    </Stack.Navigator>
  );
}
