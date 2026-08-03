"use client"

import { useQuery } from "@tanstack/react-query"

export type QuantPlanState =
  | "invalid"
  | "observe"
  | "armed"

export type QuantLimitPlan = {
  side: "buy-limit" | "sell-limit"
  state: QuantPlanState

  entry: number
  zoneLow: number
  zoneHigh: number
  stopLoss: number
  target: number

  riskDistance: number
  rewardRisk: number
  distanceAtr: number

  zoneQualityScore: number
  fillScore: number
  adverseSelectionScore: number

  winRateProxy: null
  expectancyRProxy: null

  invalidReasons: string[]
  evidence: string[]
  risks: string[]
}

export type QuantAnalysis = {
  modelVersion: string
  calibrated: boolean
  researchOnly: boolean

  currentPrice: number
  latestBarTime: string
  barCount: number

  indicators: {
    ema20: number
    ema50: number
    ema200: number
    atr14: number
    rsi14: number
    volatilityPercentile: number
  }

  regime: {
    type: "uptrend" | "downtrend" | "range"
    strengthScore: number
  }

  plans: {
    buyLimit: QuantLimitPlan
    sellLimit: QuantLimitPlan
  }

  warnings: string[]
}

import type { QuantDecision } from "@/lib/quant/decision"

export type { QuantDecision }

type QuantResponse =
  | {
      success: true
      marketOpen: boolean
      dataSource: "supabase"
      analysis: QuantAnalysis
      decision: QuantDecision
    }
  | {
      success: false
      message: string
    }

async function fetchQuantAnalysis() {
  const response = await fetch(
    "/api/quant/xauusd",
    {
      cache: "no-store",
    }
  )

  const payload =
    (await response.json()) as QuantResponse

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success
        ? "Không đọc được kết quả Quant."
        : payload.message
    )
  }

  return payload
}

export function useQuantAnalysis() {
  return useQuery({
    queryKey: ["quant", "xauusd", "m15"],
    queryFn: fetchQuantAnalysis,

    staleTime: 30_000,

    refetchInterval: (query) =>
      query.state.data?.marketOpen
        ? 60_000
        : 15 * 60_000,

    refetchIntervalInBackground: false,
  })
}