import type { RecipeConfig } from "@zealakit/core/ecosystem";
import alembic from "./alembic.js";
import dockerPython from "./docker-python.js";
import docsPython from "./docs-python.js";
import eventbusPython from "./eventbus-python.js";
import eventbusRedisPython from "./eventbus-redis-python.js";
import githubActionsPython from "./github-actions-python.js";
import graphqlPython from "./graphql-python.js";
import grpcPython from "./grpc-python.js";
import postgresPython from "./postgres-python.js";
import realtimePython from "./realtime-python.js";
import sqlalchemy from "./sqlalchemy.js";

/** Registration order is prompt / Info order. */
export const RECIPE_LIST: RecipeConfig[] = [
  sqlalchemy,
  alembic,
  postgresPython,
  eventbusPython,
  eventbusRedisPython,
  grpcPython,
  realtimePython,
  graphqlPython,
  dockerPython,
  docsPython,
  githubActionsPython,
];
