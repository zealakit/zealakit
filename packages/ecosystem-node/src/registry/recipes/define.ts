import type {
  NpmRecipeManifest,
  RecipeConfig,
  RecipeFileTransform,
} from "@zealakit/core/ecosystem";

import { isJsonObject } from "../../json.js";

const NODE_RECIPE_PREFIX = "node/";

/** Authoring shape: npm fields stay flat; `defineRecipe` folds them into `manifest`. */
export type NodeRecipeInput = Omit<RecipeConfig, "manifest"> &
  Partial<Omit<NpmRecipeManifest, "ecosystem">>;

/** Typed recipe modules (monitor locates the object after `defineRecipe(`). */
export function defineRecipe(input: NodeRecipeInput): RecipeConfig {
  const { packages, devDependencies, scripts, overlayPackages, overlayDevDependencies, ...rest } =
    input;
  return {
    ...rest,
    path: rest.path ?? `${NODE_RECIPE_PREFIX}${rest.id}`,
    ecosystem: rest.ecosystem ?? "node",
    manifest: {
      ecosystem: "node",
      packages: packages ?? {},
      devDependencies: devDependencies ?? {},
      scripts: scripts ?? {},
      ...(overlayPackages ? { overlayPackages } : {}),
      ...(overlayDevDependencies ? { overlayDevDependencies } : {}),
    },
  };
}

export function appendExport(file: string, specifier: string): RecipeFileTransform {
  return { file, append: `export * from "${specifier}";` };
}

/** Wrap `<App />` in `src/main.tsx` with a provider exported from `src/app/<file>`. */
export function viteReactAppProvider(provider: string, file: string): RecipeFileTransform[] {
  return [
    {
      file: "src/main.tsx",
      pattern: /import App from "\.\/app";/,
      replacement: (match) => `${match}\nimport { ${provider} } from "./app/${file}";`,
    },
    {
      file: "src/main.tsx",
      pattern: /<App \/>/g,
      replacement: () => `<${provider}><App /></${provider}>`,
    },
  ];
}

type NextUiProviders = {
  /** SSR style registry mounted in the root layout `<body>` */
  registry: { name: string; from: string };
  /** Client theme provider mounted inside `NextIntlClientProvider` */
  theme: { name: string; file: string };
};

export function nextUiProviders({ registry, theme }: NextUiProviders): RecipeFileTransform[] {
  return [
    {
      file: "src/app/layout.tsx",
      pattern: /import "\.\/globals\.css";/,
      replacement: (match) =>
        `import { ${registry.name} } from "${registry.from}";\n${match}`,
    },
    {
      file: "src/app/layout.tsx",
      // Wrap the JSX `{children}` itself so other recipes can wrap it too, in any order.
      pattern: /\{children\}/,
      replacement: () => `<${registry.name}>{children}</${registry.name}>`,
    },
    {
      file: "src/app/[locale]/layout.tsx",
      pattern: /import \{ hasLocale, NextIntlClientProvider \} from "next-intl";/,
      replacement: (match) =>
        `${match}\nimport { ${theme.name} } from "@/app/${theme.file}";`,
    },
    {
      file: "src/app/[locale]/layout.tsx",
      pattern: /return <NextIntlClientProvider>\{children\}<\/NextIntlClientProvider>;/,
      replacement: () =>
        `return (\n    <NextIntlClientProvider>\n      <${theme.name}>{children}</${theme.name}>\n    </NextIntlClientProvider>\n  );`,
    },
  ];
}

/** Register a module in `nuxt.config.ts` (template keeps a `// zealakit-modules` marker). */
export function nuxtModule(name: string): RecipeFileTransform {
  return { file: "nuxt.config.ts", marker: "// zealakit-modules", insert: `"${name}",` };
}

/** Insert top-level keys before the closing `});` of `nuxt.config.ts`. */
export function nuxtConfigKeys(block: string): RecipeFileTransform {
  return {
    file: "nuxt.config.ts",
    pattern: /\n\}\);\s*$/,
    replacement: () => `\n${block}});\n`,
  };
}

/** Structural edit: independent of tsconfig formatting or option order. */
export const ENABLE_TS_DECORATORS: RecipeFileTransform = {
  file: "tsconfig.json",
  json: (data) => {
    if (data.compilerOptions !== undefined && !isJsonObject(data.compilerOptions)) {
      throw new Error("tsconfig.json compilerOptions must be a JSON object.");
    }
    const options = isJsonObject(data.compilerOptions) ? data.compilerOptions : {};
    data.compilerOptions = options;
    options.experimentalDecorators = true;
    options.emitDecoratorMetadata = true;
  },
};

type ServerOrmWiring = {
  /** Skill folder under `.agents/skills/` referenced in the generated comments */
  skill: string;
  nest: { module: string; from: string };
  hono: { factory: string; from: string; call: string };
};

/** Commented-out ORM wiring for the DDD server templates (user enables after picking a driver). */
export function serverOrmWiring({ skill, nest, hono }: ServerOrmWiring): {
  nest: RecipeFileTransform[];
  hono: RecipeFileTransform[];
} {
  const note = `// Uncomment after configuring a DB driver + env — see .agents/skills/${skill}/SKILL.md`;

  return {
    nest: [
      {
        file: "src/bootstrap/app.module.ts",
        pattern: /import \{ Module \} from "@nestjs\/common";/,
        replacement: (match) =>
          `${match}\n${note}\n// import { ${nest.module} } from "${nest.from}";`,
      },
      {
        file: "src/bootstrap/app.module.ts",
        // Anchor on the opening bracket so other recipes can add modules in any order.
        pattern: /imports: \[/,
        replacement: (match) => `${match}\n    // ${nest.module},\n    `,
      },
    ],
    hono: [
      {
        file: "src/bootstrap/container.ts",
        pattern: /import \{ createFeatureA \} from "\.\/modules\/feature-a\.js";/,
        replacement: (match) =>
          `${note}\n// import { ${hono.factory} } from "${hono.from}";\n${match}`,
      },
      {
        file: "src/bootstrap/container.ts",
        pattern: /export function createContainer\(\): AppContainer \{\n {2}return \{/,
        replacement: (match) =>
          match.replace(
            /\n {2}return \{$/,
            `\n  // ${hono.call} // wire into adapters after configuring a driver\n  return {`,
          ),
      },
    ],
  };
}
