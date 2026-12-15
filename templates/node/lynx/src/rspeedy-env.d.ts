/// <reference types="@lynx-js/rspeedy/client" />
/// <reference types="@lynx-js/react" />

interface ImportMetaEnv {
  readonly PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
  readonly webpackHot?: {
    accept: () => void;
  };
}

declare module "*.css" {}
