import type { RecipeConfig } from "@zealakit/core/ecosystem";
import antd from "./antd.js";
import axios from "./axios.js";
import betterAuth from "./better-auth.js";
import biome from "./biome.js";
import clientSharedPieces from "./client-shared-pieces.js";
import docker from "./docker.js";
import docs from "./docs.js";
import dompurify from "./dompurify.js";
import drizzleOrm from "./drizzle-orm.js";
import eslint from "./eslint.js";
import eventbusNode from "./eventbus-node.js";
import eventbusRedisNode from "./eventbus-redis-node.js";
import graphqlNode from "./graphql-node.js";
import grpcNode from "./grpc-node.js";
import honoAuth from "./hono-auth.js";
import hookformZod from "./hookform-zod.js";
import kyjs from "./kyjs.js";
import lodash from "./lodash.js";
import mikroOrm from "./mikro-orm.js";
import mui from "./mui.js";
import nanostores from "./nanostores.js";
import nativewind from "./nativewind.js";
import nestAuth from "./nest-auth.js";
import nuxtUi from "./nuxt-ui.js";
import oxc from "./oxc.js";
import pinia from "./pinia.js";
import prisma from "./prisma.js";
import reactNativeCompat from "./react-native-compat.js";
import reactNativeReusables from "./react-native-reusables.js";
import realtimeNode from "./realtime-node.js";
import sass from "./sass.js";
import shadcnUi from "./shadcn-ui.js";
import shadcnVue from "./shadcn-vue.js";
import storybook from "./storybook.js";
import tailwindcss from "./tailwindcss.js";
import tanstackCharts from "./tanstack-charts.js";
import tanstackQuery from "./tanstack-query.js";
import tauriShell from "./tauri-shell.js";
import typeOrm from "./type-orm.js";
import unocss from "./unocss.js";
import unovis from "./unovis.js";
import veeValidateZod from "./vee-validate-zod.js";
import vitest from "./vitest.js";
import xyflow from "./xyflow.js";
import zealakitChrono from "./zealakit-chrono.js";
import zealakitCssDoctor from "./zealakit-css-doctor.js";
import zealakitDatagrid from "./zealakit-datagrid.js";
import zealakitDisclosure from "./zealakit-disclosure.js";
import zealakitHeadlessKit from "./zealakit-headless-kit.js";
import zealakitMedia from "./zealakit-media.js";
import zealakitNotice from "./zealakit-notice.js";
import zealakitOmniselect from "./zealakit-omniselect.js";
import zealakitOverlay from "./zealakit-overlay.js";
import zealakitPatternInput from "./zealakit-pattern-input.js";
import zealakitPdf from "./zealakit-pdf.js";
import zealakitProgress from "./zealakit-progress.js";
import zealakitQuill from "./zealakit-quill.js";
import zealakitQuillViewer from "./zealakit-quill-viewer.js";
import zealakitRnFoundation from "./zealakit-rn-foundation.js";
import zealakitToggle from "./zealakit-toggle.js";
import zealakitTreeview from "./zealakit-treeview.js";
import zealakitUiBase from "./zealakit-ui-base.js";
import zealakitUiEngine from "./zealakit-ui-engine.js";
import zustand from "./zustand.js";

/** Registration order = prompt option order. One module per recipe: `./<id>.ts`. */
export const RECIPE_LIST: RecipeConfig[] = [
  oxc,
  biome,
  eslint,
  zustand,
  pinia,
  nanostores,
  clientSharedPieces,
  lodash,
  hookformZod,
  veeValidateZod,
  kyjs,
  axios,
  tanstackQuery,
  antd,
  mui,
  shadcnUi,
  nuxtUi,
  shadcnVue,
  tailwindcss,
  unocss,
  sass,
  storybook,
  vitest,
  docker,
  docs,
  dompurify,
  tauriShell,
  betterAuth,
  honoAuth,
  nestAuth,
  eventbusNode,
  eventbusRedisNode,
  grpcNode,
  realtimeNode,
  graphqlNode,
  typeOrm,
  mikroOrm,
  drizzleOrm,
  prisma,
  zealakitUiBase,
  zealakitHeadlessKit,
  zealakitUiEngine,
  zealakitOverlay,
  zealakitNotice,
  zealakitOmniselect,
  zealakitDisclosure,
  zealakitToggle,
  zealakitProgress,
  zealakitTreeview,
  zealakitPatternInput,
  zealakitChrono,
  zealakitDatagrid,
  zealakitCssDoctor,
  zealakitMedia,
  zealakitPdf,
  zealakitQuill,
  zealakitQuillViewer,
  zealakitRnFoundation,
  reactNativeCompat,
  xyflow,
  tanstackCharts,
  unovis,
  nativewind,
  reactNativeReusables,
];

/** Local map for monitor / tooling before (or alongside) core registration. */
export const recipes: Record<string, RecipeConfig> = Object.fromEntries(
  RECIPE_LIST.map((recipe) => [recipe.id, recipe]),
);
