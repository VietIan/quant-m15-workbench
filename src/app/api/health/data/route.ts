import { NextResponse } from "next/server"

import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
import { createAdminClient } from "@/lib/supabase/admin"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Ngưỡng độ trễ tính bằng phút khi thị trường mở
const LAG_WARN_MINUTES = 20
const LAG_ERROR_MINUTES = 45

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

type DataHealthPayload = {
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

export async function GET() {
  const now = new Date()
  const receivedAt = now.toISOString()
  const marketOpen = isXmGoldM15BarTradable(now)

  try {
    const supabase = createAdminClient()

    // Lấy nến tradable mới nhất
    const { data: latestTradableRows, error: tradableError } =
      await supabase
        .from("market_bars")
        .select("bar_time, quality_status")
        .eq("provider", "twelve-data")
        .eq("symbol", "XAU/USD")
        .eq("timeframe", "15min")
        .eq("is_closed", true)
        .eq("is_tradable_session", true)
        .neq("quality_status", "fail")
        .order("bar_time", { ascending: false })
        .limit(1)

    if (tradableError) {
      throw new Error(tradableError.message)
    }

    // Lấy tổng số nến đang dùng được (usable)
    const { count: usableBarCount, error: countError } = await supabase
      .from("market_bars")
      .select("id", { count: "exact", head: true })
      .eq("provider", "twelve-data")
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")
      .eq("is_closed", true)
      .eq("is_tradable_session", true)
      .neq("quality_status", "fail")

    if (countError) {
      throw new Error(countError.message)
    }

    // Lấy tổng nến đã lưu (bao gồm cả ngoài phiên)
    const { count: storedCount, error: storedError } = await supabase
      .from("market_bars")
      .select("id", { count: "exact", head: true })
      .eq("provider", "twelve-data")
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")

    if (storedError) {
      throw new Error(storedError.message)
    }

    const excludedCount = Math.max(
      0,
      (storedCount ?? 0) - (usableBarCount ?? 0)
    )

    // Lấy collector run gần nhất
    const { data: collectorRows, error: collectorError } =
      await supabase
        .from("market_ingestion_runs")
        .select(
          "id, status, quality_status, requested_count, stored_count, excluded_count, error_message, started_at, completed_at"
        )
        .eq("provider", "twelve-data")
        .eq("symbol", "XAU/USD")
        .eq("timeframe", "15min")
        .order("started_at", { ascending: false })
        .limit(1)

    if (collectorError) {
      throw new Error(collectorError.message)
    }

    const latestCollectorRow = collectorRows?.[0] ?? null

    const latestCollectorRun: CollectorRunSummary | null =
      latestCollectorRow
        ? {
            id: latestCollectorRow.id,
            status: latestCollectorRow.status,
            qualityStatus: latestCollectorRow.quality_status ?? null,
            requestedCount: latestCollectorRow.requested_count,
            storedCount: latestCollectorRow.stored_count,
            excludedCount: latestCollectorRow.excluded_count,
            errorMessage: latestCollectorRow.error_message ?? null,
            startedAt: latestCollectorRow.started_at,
            completedAt: latestCollectorRow.completed_at ?? null,
          }
        : null

    const latestTradableBarTime =
      latestTradableRows?.[0]?.bar_time ?? null

    // Tính độ trễ: so thời gian mở nến tiếp theo dự kiến với now
    let lagMinutes: number | null = null

    if (latestTradableBarTime) {
      const barTime = new Date(latestTradableBarTime)
      // Nến M15 đóng sau 15 phút
      const expectedNextOpen =
        barTime.getTime() + 15 * 60_000
      lagMinutes = Math.max(
        0,
        Math.floor((now.getTime() - expectedNextOpen) / 60_000)
      )
    }

    // Xác định healthStatus
    const issues: string[] = []
    let healthStatus: HealthStatus

    if (!marketOpen) {
      healthStatus = "closed"
      // Khi market đóng không báo lỗi collector
      if (!latestTradableBarTime) {
        issues.push("Chưa có nến tradable trong cơ sở dữ liệu.")
      }
    } else {
      // Market đang mở
      if (usableBarCount === 0 || !latestTradableBarTime) {
        healthStatus = "error"
        issues.push(
          "Không có nến tradable nào trong cơ sở dữ liệu."
        )
      } else if (
        lagMinutes !== null &&
        lagMinutes > LAG_ERROR_MINUTES
      ) {
        healthStatus = "error"
        issues.push(
          `Dữ liệu trễ ${lagMinutes} phút (vượt ngưỡng ${LAG_ERROR_MINUTES} phút).`
        )
      } else if (
        lagMinutes !== null &&
        lagMinutes > LAG_WARN_MINUTES
      ) {
        healthStatus = "warning"
        issues.push(
          `Dữ liệu trễ ${lagMinutes} phút (trên ngưỡng cảnh báo ${LAG_WARN_MINUTES} phút).`
        )
      } else {
        healthStatus = "good"
      }

      // Kiểm tra collector run gần nhất khi market mở
      if (
        latestCollectorRun?.status === "failed" &&
        healthStatus === "good"
      ) {
        healthStatus = "warning"
        issues.push("Collector run gần nhất báo thất bại.")
      }
    }

    const payload: DataHealthPayload = {
      marketOpen,
      source: "twelve-data",
      pricingMode: "composite-mid",
      executionVenue: "not-xm",
      latestRawBarTime: latestTradableBarTime,
      latestTradableBarTime,
      latestClosedBarTime: latestTradableBarTime,
      latestCollectorRun,
      collectorStatus: latestCollectorRun?.status ?? null,
      storedCount: storedCount ?? 0,
      excludedCount,
      usableBarCount: usableBarCount ?? 0,
      lagMinutes: marketOpen ? lagMinutes : null,
      healthStatus,
      issues,
      timezone: "America/New_York",
      receivedAt,
    }

    return NextResponse.json({
      success: true,
      data: payload,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Không đọc được sức khỏe dữ liệu.",
      },
      { status: 500 }
    )
  }
}
