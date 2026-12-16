import { defineRecipe } from "./define.js";

const VUE_IMPORT = {
  pattern: /import \{ createApp \} from "vue";/,
  replacement:
    'import { VueQueryPlugin } from "@tanstack/vue-query";\nimport { createApp } from "vue";',
};

export default defineRecipe({
  id: "tanstack-query",
  name: "TanStack Query",
  hint: "Server-state fetching and caching (works beside Ky/Axios)",
  category: "fetcher",
  supportedScopes: ["client", "hybrid", "mobile"],
  exclusive: false,
  overlayPackages: {
    "vite-react": { "@tanstack/react-query": "^5.108.7" },
    next: { "@tanstack/react-query": "^5.108.7" },
    "react-native": { "@tanstack/react-query": "^5.108.7" },
    lynx: { "@tanstack/react-query": "^5.108.7" },
    "vite-vue": { "@tanstack/vue-query": "^5.108.7" },
    nuxt: { "@tanstack/vue-query": "^5.108.7" },
    "vite-svelte": { "@tanstack/svelte-query": "^6.4.10" },
  },
  fileTransforms: {
    "vite-react": [
      {
        file: "src/main.tsx",
        pattern: /import App from "\.\/app";/,
        replacement:
          'import App from "./app";\nimport { QueryProvider } from "./app/query-provider";',
      },
      {
        file: "src/main.tsx",
        pattern: /<App \/>/g,
        replacement: "<QueryProvider><App /></QueryProvider>",
      },
    ],
    next: [
      {
        file: "src/app/layout.tsx",
        pattern: /import "\.\/globals\.css";/,
        replacement:
          'import { QueryProvider } from "@/app/query-provider";\nimport "./globals.css";',
      },
      {
        file: "src/app/layout.tsx",
        pattern: /\{children\}/,
        replacement: "<QueryProvider>{children}</QueryProvider>",
      },
    ],
    "vite-vue": [
      { file: "src/main.ts", ...VUE_IMPORT },
      {
        file: "src/main.ts",
        pattern: /app\.use\(router\)\.mount\(rootElement\);/,
        replacement: "app.use(VueQueryPlugin);\napp.use(router).mount(rootElement);",
      },
    ],
    "vite-svelte": [
      {
        file: "src/routes/+layout.svelte",
        pattern: /let \{ children \} = \$props\(\);/,
        replacement:
          'import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";\n\n  const queryClient = new QueryClient({\n    defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },\n  });\n  let { children } = $props();',
      },
      {
        file: "src/routes/+layout.svelte",
        pattern: /\{@render children\(\)\}/,
        replacement:
          "<QueryClientProvider client={queryClient}>\n  {@render children()}\n</QueryClientProvider>",
      },
    ],
    "react-native": [
      {
        file: "src/app/index.tsx",
        pattern: /import \{ RootNavigator \} from "\.\/navigation";/,
        replacement:
          'import { QueryProvider } from "./query-provider";\nimport { RootNavigator } from "./navigation";',
      },
      {
        file: "src/app/index.tsx",
        pattern: /<RootNavigator \/>/,
        replacement: "<QueryProvider>\n          <RootNavigator />\n        </QueryProvider>",
      },
    ],
    lynx: [
      {
        file: "src/app/index.tsx",
        pattern: /import \{ AppNavigator \} from "\.\/navigation";/,
        replacement:
          'import { AppNavigator } from "./navigation";\nimport { QueryProvider } from "./query-provider";',
      },
      {
        file: "src/app/index.tsx",
        pattern: /<AppNavigator \/>/,
        replacement: "<QueryProvider>\n          <AppNavigator />\n        </QueryProvider>",
      },
    ],
  },
});
