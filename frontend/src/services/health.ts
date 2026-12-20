import { apiFetch } from "@/services/api-client";
import type { HealthResponse } from "@/types/api";

export async function fetchBackendHealth(
  signal?: AbortSignal
): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health", {
    method: "GET",
    cache: "no-store",
    signal,
  });
}
