import { appendExport, defineRecipe } from "./define.js";

export default defineRecipe({
  id: "shadcn-ui",
  name: "shadcn/ui (core: base-ui | theme: vega | icons: lucide)",
  category: "ui",
  supportedScopes: ["client", "hybrid"],
  uiFrameworks: ["react"],
  exclusive: true,
  packages: {
    shadcn: "^4.24.1",
    "@base-ui/react": "^1.10.0",
    "@fontsource-variable/inter": "^5.3.2",
    cn: "^0.5.2",
    "class-variance-authority": "^0.7.1",
    "lucide-react": "^1.94.0",
    "tw-animate-css": "^1.5.0",
  },
  devDependencies: {
    tailwindcss: "^4.3.5",
  },
  overlayDevDependencies: {
    "vite-react": {
      "@tailwindcss/vite": "^4.3.5",
    },
    "astro-react-client": {
      "@tailwindcss/vite": "^4.3.5",
    },
    "astro-react-hybrid": {
      "@tailwindcss/vite": "^4.3.5",
    },
    next: {
      "@tailwindcss/postcss": "^4.3.5",
    },
  },
  scripts: {},
  fileTransforms: {
    "vite-react": [appendExport("src/lib/utils/index.ts", "./other")],
    "astro-react-client": [appendExport("src/lib/utils/index.ts", "./other")],
    "astro-react-hybrid": [appendExport("src/lib/utils/index.ts", "./other")],
  },
});
