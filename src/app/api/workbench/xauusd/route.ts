import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type {
  MarketBar,
  MarketDataQualityIssue,
  MarketDataQualityReport,
} from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const querySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(100)
    .max(1000)
    .default(500),
})

export async function GET(request: NextRequest) {
  const query = querySchema.safeParse({
    limit:
      request.nextUrl.searchParams.get("limit") ??
      500,
  })

  if (!query.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Số lượng nến phải nằm trong khoảng 100–1000.",
      },
      { status: 400 }
    )
  }

  try {
    const supabase = createAdminClient()

    const { data: rows, error } = await supabase
      .from("market_bars")
      .select(
        `
          bar_time,
          open_price,
          high_price,
          low_price,
          close_price,
          quality_status,
          source_received_at
        `
      )
      .eq("provider", "twelve-data")
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")
      .eq("is_closed", true)
      .eq("is_tradable_session", true)
      .neq("quality_status", "fail")
      .order("bar_time", {
        ascending: false,
      })
      .limit(query.data.limit)

    if (error) {
      throw new Error(error.message)
    }

    const bars: MarketBar[] = rows
      .map((row) => ({
        time: row.bar_time,
        open: Number(row.open_price),
        high: Number(row.high_price),
        low: Number(row.low_price),
        close: Number(row.close_price),
      }))
      .reverse()

    const latestRow = rows.at(0)
    const now = new Date()

    const marketOpen =
      isXmGoldM15BarTradable(now)

    const latestBarTime = latestRow
      ? new Date(latestRow.bar_time)
      : null

    // Tuổi nến tính từ thời điểm đóng nến M15 (bar_time + 15 phút)
    const latestBarCloseTime = latestBarTime
      ? latestBarTime.getTime() + 15 * 60_000
      : null

    const ageMinutes = latestBarCloseTime
      ? Math.max(
          0,
          Math.floor((now.getTime() - latestBarCloseTime) / 60_000)
        )
      : null

    const historyReady = bars.length >= 200

    const issues: MarketDataQualityIssue[] = []

    if (bars.length === 0) {
      issues.push({
        code: "NO_BARS",
        severity: "error",
        message:
          "Supabase chưa có dữ liệu nến XAU/USD M15.",
      })
    }

    if (!marketOpen) {
      issues.push({
        code: "OUTSIDE_TRADABLE_SESSION",
        severity: "info",
        message:
          "Thị trường hiện ngoài phiên giao dịch theo profile XM.",
      })
    }

    if (
      marketOpen &&
      ageMinutes !== null &&
      ageMinutes > 45
    ) {
      issues.push({
        code: "STALE_DATA",
        severity: "warning",
        message:
          "Nến trong Supabase đã cũ hơn 45 phút kể từ thời điểm đóng.",
      })
    }

    const hasError = issues.some(
      (issue) => issue.severity === "error"
    )

    const hasWarning = issues.some(
      (issue) => issue.severity === "warning"
    )

    const quality: MarketDataQualityReport = {
      status: hasError
        ? "fail"
        : hasWarning
          ? "warning"
          : "pass",

      usableForLiveAnalysis:
        marketOpen &&
        historyReady &&
        ageMinutes !== null &&
        ageMinutes <= 45 &&
        !hasError,

      totalBars: bars.length,
      tradableBars: bars.length,
      excludedBars: 0,

      lastBarTime:
        latestRow?.bar_time ?? null,

      lastTradableBarTime:
        latestRow?.bar_time ?? null,

      issues,
    }

    return NextResponse.json({
      success: true,
      data: {
        source: "supabase",
        provider: "twelve-data",

        symbol: "XAU/USD",
        interval: "15min",
        timezone: "UTC",

        pricingMode: "composite-mid",
        executionVenue: "not-xm",

        receivedAt:
          latestRow?.source_received_at ??
          now.toISOString(),

        market: {
          isOpen: marketOpen,
          brokerProfile: "XM dự kiến",
          brokerTimezone: "Europe/Athens",
        },

        historyReady,
        ageMinutes,
        quality,
        bars,
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Không tạo được dữ liệu workbench.",
      },
      { status: 500 }
    )
  }
}