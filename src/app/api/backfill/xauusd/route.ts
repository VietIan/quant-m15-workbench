import { timingSafeEqual } from "node:crypto"

import { type NextRequest, NextResponse } from "next/server"
import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
import { fetchXauUsdBars } from "@/lib/market-data/providers/twelve-data"
import {
  createIngestionRun,
  finishIngestionRun,
  upsertMarketBarsInBatches,
} from "@/lib/market-data/repository"
import type { MarketBar } from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const M15_DURATION_MS = 15 * 60_000

function isAuthorized(
  request: NextRequest,
  expectedSecret: string
): boolean {
  const authorization =
    request.headers.get("authorization")

  if (!authorization?.startsWith("Bearer ")) {
    return false
  }

  const providedSecret = authorization.slice(7)

  const expectedBuffer = Buffer.from(expectedSecret)
  const providedBuffer = Buffer.from(providedSecret)

  if (expectedBuffer.length !== providedBuffer.length) {
    return false
  }

  return timingSafeEqual(
    expectedBuffer,
    providedBuffer
  )
}

function parseUtcTime(time: string): Date | null {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

  const date = new Date(
    normalized.endsWith("Z") ? normalized : `${normalized}Z`
  )

  return Number.isNaN(date.getTime()) ? null : date
}

function isValidOhlc(bar: MarketBar): boolean {
  const prices = [
    bar.open,
    bar.high,
    bar.low,
    bar.close,
  ]

  return (
    prices.every(
      (price) => Number.isFinite(price) && price > 0
    ) &&
    bar.high >= Math.max(bar.open, bar.close) &&
    bar.low <= Math.min(bar.open, bar.close) &&
    bar.high >= bar.low
  )
}

function selectHistoricalBars(
  bars: MarketBar[],
  receivedAt: string
): MarketBar[] {
  const receivedTime = new Date(receivedAt).getTime()

  return bars.filter((bar) => {
    const barTime = parseUtcTime(bar.time)

    if (!barTime || !isValidOhlc(bar)) {
      return false
    }



    const isClosed =
      barTime.getTime() + M15_DURATION_MS <=
      receivedTime

                return (
                isXmGoldM15BarTradable(barTime) &&
                isClosed
                )
  })
}

export async function POST(request: NextRequest) {
  const collectorSecret =
    process.env.COLLECTOR_SECRET

  if (!collectorSecret) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Máy chủ chưa cấu hình COLLECTOR_SECRET.",
      },
      { status: 500 }
    )
  }

  if (!isAuthorized(request, collectorSecret)) {
    return NextResponse.json(
      {
        success: false,
        message: "Không có quyền chạy backfill.",
      },
      { status: 401 }
    )
  }

  let runId: number | null = null
  let requestedCount = 0

  try {
    runId = await createIngestionRun({
      provider: "twelve-data",
      symbol: "XAU/USD",
      timeframe: "15min",
    })

    const marketData = await fetchXauUsdBars({
      outputsize: 5000,
    })

    requestedCount = marketData.bars.length

    const historicalBars = selectHistoricalBars(
      marketData.bars,
      marketData.receivedAt
    )

    const excludedCount =
      requestedCount - historicalBars.length

    if (historicalBars.length === 0) {
      await finishIngestionRun({
        runId,
        status: "skipped",
        qualityStatus: marketData.quality.status,
        requestedCount,
        storedCount: 0,
        excludedCount,
      })

      return NextResponse.json({
        success: true,
        status: "skipped",
        message:
          "Không tìm thấy nến lịch sử hợp lệ để lưu.",
      })
    }

    const storedCount =
      await upsertMarketBarsInBatches(
        {
          provider: marketData.source,
          symbol: marketData.symbol,
          timeframe: marketData.interval,
          priceType: marketData.pricingMode,
          executionVenue:
            marketData.executionVenue,
          sourceReceivedAt:
            marketData.receivedAt,

          // Nến đã qua lọc riêng từng cây.
          qualityStatus: "pass",

          bars: historicalBars,
        },
        500
      )

    await finishIngestionRun({
      runId,
      status: "success",
      qualityStatus: marketData.quality.status,
      requestedCount,
      storedCount,
      excludedCount,
    })

    return NextResponse.json({
      success: true,
      status: "success",
      message: "Đã backfill dữ liệu XAU/USD M15.",
      requestedCount,
      storedCount,
      excludedCount,
      oldestBar: historicalBars.at(0)?.time ?? null,
      newestBar: historicalBars.at(-1)?.time ?? null,
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Backfill gặp lỗi không xác định."

    if (runId !== null) {
      try {
        await finishIngestionRun({
          runId,
          status: "failed",
          requestedCount,
          storedCount: 0,
          excludedCount: 0,
          errorMessage: message,
        })
      } catch (loggingError) {
        console.error(
          "Không ghi được lỗi backfill:",
          loggingError
        )
      }
    }

    return NextResponse.json(
      {
        success: false,
        status: "failed",
        message,
      },
      { status: 500 }
    )
  }
}