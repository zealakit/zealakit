import { env } from "@/configs/env";
import { CONSTANTS } from "@/libs/constants";
import { buildApiUrl } from "@/utils";
import type { HealthStatusModel } from "./models";

export async function fetchHealthStatus(): Promise<HealthStatusModel> {
  const response = await fetch(buildApiUrl(env.apiUrl, CONSTANTS.APIS.HEALTH));
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return (await response.json()) as HealthStatusModel;
}
