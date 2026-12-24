import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "react-native-compat",
  name: "React Native Compatibility Guide",
  hint: "Zero-dependency compatibility guide & agent skill for native modules, Expo Go vs. dev client/prebuild, New Architecture, and opt-in React Native Directory checks",
  category: "documentation",
  supportedScopes: ["mobile"],
  uiFrameworks: ["react-native"],
  exclusive: false,
  default: false,
});

