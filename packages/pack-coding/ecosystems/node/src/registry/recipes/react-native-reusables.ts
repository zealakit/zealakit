import { defineRecipe } from "./define.js";

const LIGHT_DARK_TOKENS = `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 240 10% 3.9%;
    --card: 0 0% 100%;
    --card-foreground: 240 10% 3.9%;
    --primary: 240 5.9% 10%;
    --primary-foreground: 0 0% 98%;
    --secondary: 240 4.8% 95.9%;
    --secondary-foreground: 240 5.9% 10%;
    --muted: 240 4.8% 95.9%;
    --muted-foreground: 240 3.8% 46.1%;
    --accent: 240 4.8% 95.9%;
    --accent-foreground: 240 5.9% 10%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 0 0% 98%;
    --border: 240 5.9% 90%;
    --input: 240 5.9% 90%;
    --ring: 240 5.9% 10%;
  }

  .dark:root {
    --background: 240 10% 3.9%;
    --foreground: 0 0% 98%;
    --card: 240 10% 3.9%;
    --card-foreground: 0 0% 98%;
    --primary: 0 0% 98%;
    --primary-foreground: 240 5.9% 10%;
    --secondary: 240 3.7% 15.9%;
    --secondary-foreground: 0 0% 98%;
    --muted: 240 3.7% 15.9%;
    --muted-foreground: 240 5% 64.9%;
    --accent: 240 3.7% 15.9%;
    --accent-foreground: 0 0% 98%;
    --destructive: 0 72% 51%;
    --destructive-foreground: 0 0% 98%;
    --border: 240 3.7% 15.9%;
    --input: 240 3.7% 15.9%;
    --ring: 240 4.9% 83.9%;
  }
}`;

const TAILWIND_SEMANTIC_THEME = `  darkMode: "class",
  content: ["./index.ts", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
    },
  },`;

export default defineRecipe({
  id: "react-native-reusables",
  name: "React Native Reusables",
  hint: "Accessible RN primitives + semantic tokens (NativeWind)",
  category: "ui",
  supportedScopes: ["mobile"],
  uiFrameworks: ["react-native"],
  exclusive: true,
  default: false,
  dependsOn: ["nativewind"],
  packages: {
    "@rn-primitives/slot": "^1.5.2",
    "@rn-primitives/types": "^1.5.2",
    "class-variance-authority": "^0.7.1",
  },
  fileTransforms: {
    "react-native": [
      {
        file: "global.css",
        pattern: /@tailwind base;\s*@tailwind components;\s*@tailwind utilities;/,
        replacement: LIGHT_DARK_TOKENS,
      },
      {
        file: "tailwind.config.js",
        pattern:
          /content:\s*\["\.\/index\.ts",\s*"\.\/src\/\*\*\/\*\.\{js,jsx,ts,tsx\}"\],\s*presets:\s*\[require\("nativewind\/preset"\)\],\s*theme:\s*\{\s*extend:\s*\{\},\s*\},/,
        replacement: TAILWIND_SEMANTIC_THEME,
      },
      {
        file: "src/layouts/main-layout.tsx",
        pattern: /bg-white dark:bg-slate-950/,
        replacement: "bg-background",
      },
      {
        file: "src/app/features/home/index.tsx",
        pattern: /^[\s\S]+$/,
        replacement: `import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Text,
} from "@/components/ui";
import { useTranslation } from "@/hooks";
import { MainLayout } from "@/layouts";
import { CONSTANTS } from "@/libs/constants";

export function HomeScreen() {
  const { t, i18n } = useTranslation();

  const toggleLocale = () => {
    const next =
      i18n.language === CONSTANTS.LOCALES.SUPPORTED[0]
        ? CONSTANTS.LOCALES.SUPPORTED[1]
        : CONSTANTS.LOCALES.SUPPORTED[0];
    void i18n.changeLanguage(next);
  };

  return (
    <MainLayout className="justify-center">
      <Card>
        <CardHeader>
          <CardTitle>{t("common:APP_TITLE")}</CardTitle>
          <CardDescription>{t("common:WELCOME")}</CardDescription>
        </CardHeader>
        <CardContent className="gap-4">
          <Text className="text-sm text-muted-foreground">{t("message:READY")}</Text>
          <Button onPress={toggleLocale} className="self-start">
            <Text>
              {t("action:SWITCH_LANGUAGE")} ({i18n.language.toUpperCase()})
            </Text>
          </Button>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
`,
      },
    ],
  },
});
