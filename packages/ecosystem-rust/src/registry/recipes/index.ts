import type { RecipeConfig } from "@zealakit/core/ecosystem";

import dockerRust from "./docker-rust.js";
import eventbusRedisRust from "./eventbus-redis-rust.js";
import eventbusRust from "./eventbus-rust.js";
import graphqlRust from "./graphql-rust.js";
import grpcRust from "./grpc-rust.js";
import realtimeRust from "./realtime-rust.js";
import rustAuth from "./rust-auth.js";
import seaOrm from "./sea-orm.js";
import sqlx from "./sqlx.js";

export const RECIPE_LIST: RecipeConfig[] = [
  sqlx,
  seaOrm,
  rustAuth,
  eventbusRust,
  eventbusRedisRust,
  grpcRust,
  realtimeRust,
  graphqlRust,
  dockerRust,
];
