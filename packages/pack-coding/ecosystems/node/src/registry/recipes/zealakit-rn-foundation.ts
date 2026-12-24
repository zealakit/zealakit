import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "zealakit-rn-foundation",
  name: "Zealakit RN Foundation",
  hint: "Zero-UI Expo/RN runtime foundation (WebView bridge, overlay back-stack, keyboard, measure, viewport, announcer, app-state)",
  category: "utils",
  supportedScopes: ["mobile"],
  uiFrameworks: ["react-native"],
  exclusive: false,
  default: true,
  packages: {
    "@zealakit/rn-foundation": "1.0.0-beta.1",
  },
  fileTransforms: {
    "react-native": [
      {
        file: "src/app/index.tsx",
        pattern: /import \{ NavigationContainer \} from "@react-navigation\/native";/,
        replacement:
          'import { NavigationContainer } from "@react-navigation/native";\nimport { OverlayProvider } from "@zealakit/rn-foundation/overlay";',
      },
      {
        file: "src/app/index.tsx",
        pattern: /^([ \t]*)<RootNavigator \/>/m,
        replacement: "$1<OverlayProvider>\n$1  <RootNavigator />\n$1</OverlayProvider>",
      },
    ],
  },
});
