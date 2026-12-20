"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { RaiseLogo } from "@/components/raise-logo";
import { useAuth } from "@/context/auth-context";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
      router.replace(`/auth${target}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface text-on-surface">
        <RaiseLogo className="h-10 w-10 shadow-sm" />
        <p className="font-label text-label-md text-on-surface-variant">
          {isLoading
            ? "Verifying your research session..."
            : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
