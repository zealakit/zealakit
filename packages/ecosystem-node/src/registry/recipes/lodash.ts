import { appendExport, defineRecipe } from "./define.js";

export default defineRecipe({
  id: "lodash",
  name: "Lodash",
  hint: "Optional utility helpers (FE lib/utils/common, BE shared/utils/common — re-exported via utils/index.ts)",
  category: "utils",
  supportedScopes: ["client", "hybrid", "server", "mobile"],
  exclusive: false,
  default: false,
  packages: {
    lodash: "^4.17.21",
  },
  devDependencies: {
    "@types/lodash": "^4.17.16",
  },
  fileTransforms: {
    "vite-react": [appendExport("src/lib/utils/index.ts", "./common")],
    "vite-vue": [appendExport("src/lib/utils/index.ts", "./common")],
    "vite-svelte": [appendExport("src/lib/utils/index.ts", "./common")],
    next: [appendExport("src/lib/utils/index.ts", "./common")],
    nuxt: [appendExport("app/lib/utils/index.ts", "./common")],
    "astro-react-client": [appendExport("src/lib/utils/index.ts", "./common")],
    "astro-react-hybrid": [appendExport("src/lib/utils/index.ts", "./common")],
    hono: [appendExport("src/shared/utils/index.ts", "./common.js")],
    nest: [appendExport("src/shared/utils/index.ts", "./common.js")],
    "react-native": [appendExport("src/lib/utils/index.ts", "./common")],
    lynx: [appendExport("src/lib/utils/index.ts", "./common")],
  },
});
