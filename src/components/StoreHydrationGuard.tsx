"use client";

import { useState, useEffect, type ReactNode } from "react";

/**
 * Prevents hydration mismatch caused by Zustand in-memory store
 * differing between SSR (initial state) and CSR (possibly mutated state).
 * Renders children only after client mount.
 */
export default function StoreHydrationGuard({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex h-12 w-12 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-500" />
            <span className="text-lg">✦</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
