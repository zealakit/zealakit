import { appendExport, defineRecipe, nuxtConfigKeys, nuxtModule } from "./define.js";

export default defineRecipe({
  id: "shadcn-vue",
  name: "shadcn-vue (style: new-york | icons: lucide)",
  category: "ui",
  supportedScopes: ["client", "hybrid"],
  uiFrameworks: ["vue"],
  exclusive: true,
  packages: {
    "reka-ui": "^2.12.0",
    "class-variance-authority": "^0.7.1",
    clsx: "^2.1.1",
    "tailwind-merge": "^3.7.3",
    "@lucide/vue": "^1.92.0",
    "tw-animate-css": "^1.5.0",
  },
  overlayPackages: {
    nuxt: {
      "shadcn-nuxt": "^2.9.0",
    },
  },
  devDependencies: {
    tailwindcss: "^4.3.5",
  },
  overlayDevDependencies: {
    "vite-vue": {
      "@tailwindcss/vite": "^4.3.5",
    },
    nuxt: {
      "@tailwindcss/vite": "^4.3.5",
    },
  },
  scripts: {},
  fileTransforms: {
    "vite-vue": [appendExport("src/lib/utils/index.ts", "./other")],
    nuxt: [
      appendExport("app/lib/utils/index.ts", "./other"),
      {
        file: "nuxt.config.ts",
        pattern: /^/,
        replacement: 'import tailwindcss from "@tailwindcss/vite";\n',
      },
      nuxtModule("shadcn-nuxt"),
      nuxtConfigKeys(
        '  shadcn: {\n    prefix: "",\n    componentDir: "./app/components/ui",\n  },\n  vite: {\n    plugins: [tailwindcss()],\n  },\n',
      ),
    ],
  },
});
