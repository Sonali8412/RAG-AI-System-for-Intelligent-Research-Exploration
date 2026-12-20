export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  version: string;
  timestamp: string;
}

export interface ApiErrorPayload {
  detail?: string;
}
