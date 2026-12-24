/** Raw options for `zealakit create` / the root scaffold command. */
export type CliOptions = {
  template?: string;
  with?: string;
  /** Optional UI library recipe id (or `none`). */
  ui?: string;
  /** Optional styling system recipe id (or `none`). */
  styling?: string;
  /** Non-interactive: never prompts; a non-empty target is refused unless `--force`. */
  yes?: boolean;
  /** Overwrite a non-empty target without asking. */
  force?: boolean;
  dryRun?: boolean;
  json?: boolean;
  /** Package manager for install / next-step commands (default: detected). */
  pm?: string;
  /** `--install` / `--no-install`; undefined = ask when interactive, else no. */
  install?: boolean;
  /** `--git` / `--no-git`; undefined = ask when interactive, else no. */
  git?: boolean;
  /** `--no-manifest` sets this to false; default true. */
  manifest?: boolean;
  /** Config file with `defaults` (overrides the project and user files). */
  config?: string;
  /** Create a workspace with several apps, e.g. `web=next,api=hono`. */
  stack?: string;
  /** Multi-app topology for `--stack`: `monorepo` (default) or `polyrepo`. */
  mode?: string;
  /** Allow external (path / github:) recipes without an interactive confirmation. */
  trustExternal?: boolean;
  /** Opt-in escape hatch to allow unsafe external recipe entries, transforms, or install scripts. */
  allowUnsafeRecipe?: boolean;
  /** Include ecosystem-appropriate Docker packaging (`Dockerfile`, `.dockerignore`, conditional `compose.yaml`). */
  docker?: boolean;
  /** Scaffold directly into the current directory instead of creating `<project-name>/`. */
  inPlace?: boolean;
  /** Alias for `--in-place` (Commander v15 sets `here` for `--in-place, --here`). */
  here?: boolean;
  /** Include Turborepo (`turbo.json`) in a monorepo `--stack`. */
  turbo?: boolean;
};
