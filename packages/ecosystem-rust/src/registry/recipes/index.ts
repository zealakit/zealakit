import type { RecipeConfig } from "@zealakit/core/ecosystem";

import dockerRust from "./docker-rust.js";
import rustAuth from "./rust-auth.js";
import seaOrm from "./sea-orm.js";
import sqlx from "./sqlx.js";

export const RECIPE_LIST: RecipeConfig[] = [sqlx, seaOrm, rustAuth, dockerRust];
