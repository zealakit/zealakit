import { env } from "@/configs/env";
import { CONSTANTS } from "@/lib/constants";
import { buildApiUrl } from "@/lib/utils";
import type { HealthStatusModel } from "./models";

export async function fetchHealthStatus(): Promise<HealthStatusModel> {
  "background only";
  const response = await fetch(buildApiUrl(env.apiUrl, CONSTANTS.APIS.HEALTH));
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return (await response.json()) as HealthStatusModel;
}
