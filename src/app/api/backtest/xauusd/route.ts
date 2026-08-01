import { type NextRequest, NextResponse } from "next/server"

import { createAdminClient } from "@/lib/supabase/admin"
import { runBacktest, BACKTEST_CONFIG } from "@/lib/quant/backtest"
import type { MarketBar } from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
// Backtest có thể mất thời gian với nhiều bar
export const maxDuration = 60

const CACHE_DURATION_MS = 15 * 60_000 // 15 phút

// In-memory cache đơn giản (không dùng cho serverless nhiều instance,
// nhưng đủ để tránh spam trong Vercel single request)
type CacheEntry = {
  result: ReturnType<typeof runBacktest>
  newestBarTime: string
  configHash: string
  cachedAt: number
}

let cache: CacheEntry | null = null

function isCacheValid(
  entry: CacheEntry,
  newestBarTime: string,
  cfgHash: string
): boolean {
  const age = Date.now() - entry.cachedAt

  return (
    age < CACHE_DURATION_MS &&
    entry.newestBarTime === newestBarTime &&
    entry.configHash === cfgHash
  )
}

// Đọc bars từ Supabase theo batch để tránh vượt limit 1000 rows
async function fetchTradableBars(): Promise<MarketBar[]> {
  const supabase = createAdminClient()
  const batchSize = 1000
  const allBars: MarketBar[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from("market_bars")
      .select(
        "bar_time, open_price, high_price, low_price, close_price"
      )
      .eq("provider", "twelve-data")
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")
      .eq("is_closed", true)
      .eq("is_tradable_session", true)
      .neq("quality_status", "fail")
      .order("bar_time", { ascending: true })
      .range(offset, offset + batchSize - 1)

    if (error) {
      throw new Error(`Supabase query thất bại: ${error.message}`)
    }

    if (!data || data.length === 0) {
      hasMore = false
      break
    }

    const batch: MarketBar[] = data.map((row) => ({
      time: row.bar_time,
      open: Number(row.open_price),
      high: Number(row.high_price),
      low: Number(row.low_price),
      close: Number(row.close_price),
    }))

    allBars.push(...batch)

    if (data.length < batchSize) {
      hasMore = false
    } else {
      offset += batchSize
    }
  }

  return allBars
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const wantCsv = url.searchParams.get("format") === "csv"
  const tradePage = parseInt(
    url.searchParams.get("tradePage") ?? "1",
    10
  )
  const tradePageSize = 100 // Giới hạn trade details mỗi trang

  try {
    const bars = await fetchTradableBars()
    const newestBarTime = bars.at(-1)?.time ?? ""
    const cfgHash = BACKTEST_CONFIG.modelVersion + "_" + [
      BACKTEST_CONFIG.minLookbackBars,
      BACKTEST_CONFIG.maxPendingBars,
      BACKTEST_CONFIG.maxHoldBars,
      BACKTEST_CONFIG.signalEveryNBars,
      BACKTEST_CONFIG.minZoneQualityScore,
      BACKTEST_CONFIG.minFillScore,
      BACKTEST_CONFIG.maxAdverseScore,
      BACKTEST_CONFIG.researchCostR,
    ].join("_")

    // Kiểm tra cache
    if (cache && isCacheValid(cache, newestBarTime, cfgHash)) {
      const result = cache.result

      if (wantCsv) {
        return buildCsvResponse(result.trades)
      }

      return NextResponse.json({
        success: true,
        cached: true,
        data: {
          ...result,
          trades: paginateTrades(
            result.trades,
            tradePage,
            tradePageSize
          ),
        },
      })
    }

    // Chạy backtest
    const result = runBacktest(bars)

    // Lưu cache
    cache = {
      result,
      newestBarTime,
      configHash: cfgHash,
      cachedAt: Date.now(),
    }

    if (wantCsv) {
      return buildCsvResponse(result.trades)
    }

    return NextResponse.json({
      success: true,
      cached: false,
      data: {
        ...result,
        trades: paginateTrades(
          result.trades,
          tradePage,
          tradePageSize
        ),
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Backtest gặp lỗi không xác định.",
      },
      { status: 500 }
    )
  }
}

function paginateTrades(
  trades: ReturnType<typeof runBacktest>["trades"],
  page: number,
  pageSize: number
) {
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    items: trades.slice(start, end),
    totalCount: trades.length,
    page,
    pageSize,
    totalPages: Math.ceil(trades.length / pageSize),
  }
}

function buildCsvResponse(
  trades: ReturnType<typeof runBacktest>["trades"]
): NextResponse {
  const headers = [
    "signalBarTime",
    "side",
    "entry",
    "stopLoss",
    "target",
    "fillBarTime",
    "exitBarTime",
    "exitPrice",
    "outcome",
    "grossR",
    "netR",
    "ambiguous",
    "pendingBars",
    "holdingBars",
    "zoneQualityScore",
    "fillScore",
    "adverseSelectionScore",
    "riskDistance",
  ].join(",")

  const rows = trades.map((t) =>
    [
      t.signalBarTime,
      t.side,
      t.entry,
      t.stopLoss,
      t.target,
      t.fillBarTime ?? "",
      t.exitBarTime ?? "",
      t.exitPrice ?? "",
      t.outcome,
      t.grossR ?? "",
      t.netR ?? "",
      t.ambiguous,
      t.pendingBars ?? "",
      t.holdingBars ?? "",
      t.zoneQualityScore,
      t.fillScore,
      t.adverseSelectionScore,
      t.riskDistance,
    ].join(",")
  )

  const csv = [headers, ...rows].join("\n")

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        `attachment; filename="backtest-xauusd-m15.csv"`,
    },
  })
}
