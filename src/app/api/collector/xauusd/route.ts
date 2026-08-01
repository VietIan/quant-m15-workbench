import { timingSafeEqual } from "node:crypto"

import { type NextRequest, NextResponse } from "next/server"
import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
import { fetchXauUsdBars } from "@/lib/market-data/providers/twelve-data"
import {
  createIngestionRun,
  finishIngestionRun,
  upsertMarketBars,
} from "@/lib/market-data/repository"
import type { MarketBar } from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const BAR_INTERVAL_MS = 15 * 60_000
const CLOSE_BUFFER_MS = 30_000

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

function parseBarTime(time: string): Date | null {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

  const date = new Date(
    normalized.endsWith("Z") ? normalized : `${normalized}Z`
  )

  return Number.isNaN(date.getTime()) ? null : date
}



function selectClosedTradableBars(
  bars: MarketBar[],
  receivedAt: string
): MarketBar[] {
  const receivedTime = new Date(receivedAt).getTime()

  return bars.filter((bar) => {
    const barTime = parseBarTime(bar.time)

    if (!barTime) {
      return false
    }

    const closeTime =
      barTime.getTime() + BAR_INTERVAL_MS

    const isClosed =
      closeTime + CLOSE_BUFFER_MS <= receivedTime

 return (
  isClosed &&
  isXmGoldM15BarTradable(barTime)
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
        message: "Không có quyền chạy collector.",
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
      outputsize: 8,
    })

    requestedCount = marketData.bars.length

    const barsToStore = selectClosedTradableBars(
      marketData.bars,
      marketData.receivedAt
    )

    const excludedCount =
      marketData.bars.length - barsToStore.length

    if (barsToStore.length === 0) {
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
          "Không có nến M15 đã đóng trong phiên giao dịch.",
        quality: marketData.quality,
      })
    }

    const storedCount = await upsertMarketBars({
      provider: marketData.source,
      symbol: marketData.symbol,
      timeframe: marketData.interval,
      priceType: marketData.pricingMode,
      executionVenue: marketData.executionVenue,
      sourceReceivedAt: marketData.receivedAt,
      qualityStatus: marketData.quality.status,
      bars: barsToStore,
    })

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
      message: `Đã xử lý ${storedCount} nến XAU/USD M15.`,
      requestedCount,
      storedCount,
      excludedCount,
      analysisReady:
        marketData.quality.usableForLiveAnalysis,
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Collector gặp lỗi không xác định."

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
          "Không ghi được lỗi collector:",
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