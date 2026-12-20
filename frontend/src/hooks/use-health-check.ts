"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchBackendHealth } from "@/services/health";
import type { HealthResponse } from "@/types/api";

interface HealthState {
  status: "loading" | "connected" | "error";
  data: HealthResponse | null;
  error: string | null;
}

export function useHealthCheck() {
  const [state, setState] = useState<HealthState>({
    status: "loading",
    data: null,
    error: null,
  });

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setState((prev) => ({ ...prev, status: "loading", error: null }));
    try {
      const data = await fetchBackendHealth(signal);
      setState({ status: "connected", data, error: null });
    } catch (err) {
      if (signal?.aborted) return;
      const message =
        err instanceof Error ? err.message : "Unable to reach backend API";
      setState({ status: "error", data: null, error: message });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  return {
    ...state,
    refresh: () => void checkHealth(),
  };
}
