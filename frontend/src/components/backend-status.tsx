"use client";

import { RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHealthCheck } from "@/hooks/use-health-check";

export function BackendStatus() {
  const { status, data, error, refresh } = useHealthCheck();

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {status === "loading" && (
        <Badge variant="outline" className="font-mono">
          Checking /api/health...
        </Badge>
      )}
      {status === "connected" && data && (
        <>
          <Badge variant="success" className="font-mono">
            API Connected ({data.status})
          </Badge>
          <span className="font-mono text-xs text-text-gray">
            {data.service} v{data.version} · {data.environment}
          </span>
        </>
      )}
      {status === "error" && (
        <>
          <Badge variant="warning" className="font-mono">
            Backend Offline
          </Badge>
          <span className="text-xs text-text-gray">{error}</span>
        </>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={refresh}
        className="ml-auto"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Verify Connection
      </Button>
    </div>
  );
}
