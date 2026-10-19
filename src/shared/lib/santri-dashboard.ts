import { useEffect, useState } from "react";

import { ApiError, http } from "@/shared/lib/http";
import type { AuthUser } from "@/shared/types/auth";
import type { SantriDashboardResponse } from "@/shared/types/dashboard";

type DashboardCacheEntry = {
  dashboard: SantriDashboardResponse | null;
  error: string | null;
};

// The app shell is mounted per route. Retaining this per-session result keeps
// the sidebar stable while moving between a Santri's subfeatures.
const dashboardCache = new Map<string, DashboardCacheEntry>();

export function useSantriDashboard(user: AuthUser | null, token: string | null) {
  const cacheKey = getDashboardCacheKey(user, token);
  const cachedDashboard = cacheKey ? dashboardCache.get(cacheKey) : undefined;
  const [santriDashboard, setSantriDashboard] = useState<SantriDashboardResponse | null>(
    () => cachedDashboard?.dashboard ?? null
  );
  const [santriDashboardError, setSantriDashboardError] = useState<string | null>(
    () => cachedDashboard?.error ?? null
  );
  const [isSantriDashboardLoading, setIsSantriDashboardLoading] = useState(() => !cachedDashboard && Boolean(cacheKey));

  useEffect(() => {
    if (!user || !token || user.role !== "Santri") {
      setSantriDashboard(null);
      setSantriDashboardError(null);
      setIsSantriDashboardLoading(false);
      return;
    }

    if (!cacheKey) {
      return;
    }

    const activeCacheKey = cacheKey;
    const cached = dashboardCache.get(activeCacheKey);
    if (cached) {
      setSantriDashboard(cached.dashboard);
      setSantriDashboardError(cached.error);
      setIsSantriDashboardLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadDashboard() {
      setIsSantriDashboardLoading(true);
      setSantriDashboardError(null);

      try {
        const response = await http<SantriDashboardResponse>("/api/v1/dashboard/santri/me", {
          method: "GET",
          accessToken: token,
          signal: controller.signal,
        });

        dashboardCache.set(activeCacheKey, { dashboard: response, error: null });
        setSantriDashboard(response);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        const message = error instanceof ApiError ? error.message : "Dashboard santri belum dapat dimuat.";
        dashboardCache.set(activeCacheKey, { dashboard: null, error: message });
        setSantriDashboard(null);
        setSantriDashboardError(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsSantriDashboardLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [cacheKey, token, user]);

  return {
    santriDashboard,
    santriDashboardError,
    isSantriDashboardLoading,
  };
}

function getDashboardCacheKey(user: AuthUser | null, token: string | null) {
  if (!user || !token || user.role !== "Santri") {
    return null;
  }

  return `${user.userId}:${token}`;
}

export function getSidebarCaption(user: AuthUser, dashboard: SantriDashboardResponse | null) {
  switch (user.role) {
    case "DewanGuru":
      return "Dewan Guru KH2";
    case "Pengurus":
      return "Pengurus KH2";
    case "WaliSantri":
      return "Wali Santri KH2";
    case "Admin":
      return "Admin KH2";
    case "Santri":
      return `Tim: ${dashboard?.profile.tim || "-"}`;
    default:
      return user.role;
  }
}
