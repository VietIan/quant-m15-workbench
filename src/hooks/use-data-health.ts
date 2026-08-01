"use client"

import { useQuery } from "@tanstack/react-query"

type HealthStatus = "good" | "warning" | "error" | "closed"

type CollectorRunSummary = {
  id: number
  status: string
  qualityStatus: string | null
  requestedCount: number
  storedCount: number
  excludedCount: number
  errorMessage: string | null
  startedAt: string
  completedAt: string | null
}

export type DataHealth = {
  marketOpen: boolean
  source: string
  pricingMode: string
  executionVenue: string
  latestRawBarTime: string | null
  latestTradableBarTime: string | null
  latestClosedBarTime: string | null
  latestCollectorRun: CollectorRunSummary | null
  collectorStatus: string | null
  storedCount: number
  excludedCount: number
  usableBarCount: number
  lagMinutes: number | null
  healthStatus: HealthStatus
  issues: string[]
  timezone: string
  receivedAt: string
}

type DataHealthResponse =
  | { success: true; data: DataHealth }
  | { success: false; message: string }

async function fetchDataHealth(): Promise<DataHealth> {
  const response = await fetch("/api/health/data", {
    cache: "no-store",
  })

  const payload = (await response.json()) as DataHealthResponse

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success
        ? "Không đọc được sức khỏe dữ liệu."
        : payload.message
    )
  }

  return payload.data
}

export function useDataHealth() {
  return useQuery({
    queryKey: ["health", "data"],
    queryFn: fetchDataHealth,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000, // refetch mỗi 5 phút
    refetchIntervalInBackground: false,
  })
}
