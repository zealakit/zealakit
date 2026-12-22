import { appendExport, defineRecipe } from "./define.js";

export default defineRecipe({
  id: "nativewind",
  name: "NativeWind",
  hint: "Tailwind CSS utility classes for React Native / Expo",
  category: "css",
  supportedScopes: ["mobile"],
  uiFrameworks: ["react-native"],
  exclusive: true,
  default: false,
  packages: {
    nativewind: "^4.2.7",
    "react-native-reanimated": "~4.8.1",
    "react-native-worklets": "~0.14.2",
    clsx: "^2.1.1",
    "tailwind-merge": "^2.6.2",
  },
  devDependencies: {
    tailwindcss: "^3.4.19",
  },
  fileTransforms: {
    "react-native": [
      appendExport("src/utils/index.ts", "./cn"),
      {
        file: "babel.config.js",
        pattern: /presets:\s*\["babel-preset-expo"\]/,
        replacement:
          'presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }], "nativewind/babel"]',
      },
      {
        file: "metro.config.js",
        pattern: /const \{ getDefaultConfig \} = require\("expo\/metro-config"\);/,
        replacement:
          'const { getDefaultConfig } = require("expo/metro-config");\nconst { withNativeWind } = require("nativewind/metro");',
      },
      {
        file: "metro.config.js",
        pattern: /module\.exports = config;/,
        replacement: 'module.exports = withNativeWind(config, { input: "./global.css" });',
      },
      {
        file: "src/app/index.tsx",
        pattern: /import "@\/configs\/i18n";/,
        replacement: 'import "../../global.css";\nimport "@/configs/i18n";',
      },
      {
        file: "tsconfig.json",
        json: (data) => {
          const include = Array.isArray(data.include) ? (data.include as string[]) : [];
          if (!include.includes("nativewind-env.d.ts")) {
            include.push("nativewind-env.d.ts");
          }
          data.include = include;
        },
      },
    ],
  },
});
