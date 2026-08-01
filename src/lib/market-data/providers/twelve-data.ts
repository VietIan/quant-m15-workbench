import "server-only"

import { z } from "zod"

import { serverEnv } from "@/lib/env"
import { inspectXauUsdBars } from "@/lib/market-data/quality"
import type { MarketBar } from "@/types/market"

const twelveDataBarSchema = z.object({
  datetime: z.string(),
  open: z.string(),
  high: z.string(),
  low: z.string(),
  close: z.string(),
})

const twelveDataResponseSchema = z.object({
  meta: z
    .object({
      symbol: z.string(),
      interval: z.string(),
      currency_base: z.string().optional(),
      currency_quote: z.string().optional(),
      type: z.string().optional(),
    })
    .passthrough(),
  values: z.array(twelveDataBarSchema),
  status: z.string().optional(),
})

const twelveDataErrorSchema = z.object({
  status: z.literal("error"),
  code: z.number().optional(),
  message: z.string(),
})

type FetchXauUsdBarsOptions = {
  outputsize?: number
}

function parsePrice(value: string, field: string): number {
  const parsedValue = Number(value)

  if (!Number.isFinite(parsedValue)) {
    throw new Error(
      `Giá trị ${field} từ Twelve Data không hợp lệ`
    )
  }

  return parsedValue
}

export async function fetchXauUsdBars({
  outputsize = 100,
}: FetchXauUsdBarsOptions = {}) {
  const url = new URL(
    "https://api.twelvedata.com/time_series"
  )

  url.searchParams.set("symbol", "XAU/USD")
  url.searchParams.set("interval", "15min")
  url.searchParams.set("outputsize", String(outputsize))
  url.searchParams.set("timezone", "UTC")
  url.searchParams.set("format", "JSON")
  url.searchParams.set(
    "apikey",
    serverEnv.TWELVE_DATA_API_KEY
  )

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  })

  const payload: unknown = await response.json()

  const providerError =
    twelveDataErrorSchema.safeParse(payload)

  if (providerError.success) {
    throw new Error(
      `Twelve Data: ${providerError.data.message} (${providerError.data.code ?? "không có mã lỗi"})`
    )
  }

  if (!response.ok) {
    throw new Error(
      `Twelve Data trả về HTTP ${response.status}`
    )
  }

  const parsed =
    twelveDataResponseSchema.safeParse(payload)

  if (!parsed.success) {
    throw new Error(
      "Dữ liệu Twelve Data không đúng cấu trúc dự kiến"
    )
  }

  const bars: MarketBar[] = parsed.data.values
    .map((bar) => ({
      time: bar.datetime,
      open: parsePrice(bar.open, "mở cửa"),
      high: parsePrice(bar.high, "cao nhất"),
      low: parsePrice(bar.low, "thấp nhất"),
      close: parsePrice(bar.close, "đóng cửa"),
    }))
    .reverse()

  const receivedAt = new Date().toISOString()

  const quality = inspectXauUsdBars({
    bars,
    receivedAt,
    intervalMinutes: 15,
  })

  return {
    source: "twelve-data" as const,
    symbol: parsed.data.meta.symbol,
    interval: parsed.data.meta.interval,
    timezone: "UTC",
    pricingMode: "composite-mid" as const,
    executionVenue: "not-xm" as const,
    receivedAt,
    quality,
    bars,
  }
}