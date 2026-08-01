"use client"

import { useQuery } from "@tanstack/react-query"

import type {
  MarketBar,
  MarketDataQualityReport,
} from "@/types/market"

export type XauUsdMarketData = {
  source: "supabase"
  provider: "twelve-data"

  symbol: string
  interval: string
  timezone: string

  pricingMode: "composite-mid"
  executionVenue: "not-xm"

  receivedAt: string

  market: {
    isOpen: boolean
    brokerProfile: string
    brokerTimezone: string
  }

  historyReady: boolean
  ageMinutes: number | null

  quality: MarketDataQualityReport
  bars: MarketBar[]
}

type XauUsdMarketResponse =
  | {
      success: true
      data: XauUsdMarketData
    }
  | {
      success: false
      message: string
    }

async function fetchXauUsdMarket(): Promise<XauUsdMarketData> {
  const response = await fetch(
    "/api/workbench/xauusd?limit=500",
    {
      method: "GET",
      cache: "no-store",
    }
  )

  const payload =
    (await response.json()) as XauUsdMarketResponse

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success
        ? "Không đọc được dữ liệu workbench."
        : payload.message
    )
  }

  return payload.data
}

export function useXauUsdMarket() {
  return useQuery({
    queryKey: ["workbench", "xauusd", "15min"],
    queryFn: fetchXauUsdMarket,

    staleTime: 30_000,

    refetchInterval: (query) => {
      const marketData = query.state.data

      // Chỉ đọc Supabase, không tiêu tốn Twelve Data.
      return marketData?.market.isOpen
        ? 60_000
        : 15 * 60_000
    },

    refetchIntervalInBackground: false,
  })
}