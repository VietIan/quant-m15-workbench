import type {
  MarketBar,
  MarketDataQualityIssue,
  MarketDataQualityReport,
} from "@/types/market"
import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
const ONE_MINUTE_MS = 60_000

function parseUtcTime(time: string): Date | null {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

  const date = new Date(
    normalized.endsWith("Z") ? normalized : `${normalized}Z`
  )

  return Number.isNaN(date.getTime()) ? null : date
}

function isMvpTradableSession(
  date: Date
): boolean {
  return isXmGoldM15BarTradable(date)
}
function isValidOhlc(bar: MarketBar): boolean {
  const prices = [
    bar.open,
    bar.high,
    bar.low,
    bar.close,
  ]

  if (
    prices.some(
      (price) => !Number.isFinite(price) || price <= 0
    )
  ) {
    return false
  }

  if (bar.high < bar.low) {
    return false
  }

  if (bar.high < Math.max(bar.open, bar.close)) {
    return false
  }

  if (bar.low > Math.min(bar.open, bar.close)) {
    return false
  }

  return true
}

type InspectMarketBarsOptions = {
  bars: MarketBar[]
  receivedAt: string
  intervalMinutes: number
}

export function inspectXauUsdBars({
  bars,
  receivedAt,
  intervalMinutes,
}: InspectMarketBarsOptions): MarketDataQualityReport {
  const issues: MarketDataQualityIssue[] = []

  if (bars.length === 0) {
    return {
      status: "fail",
      usableForLiveAnalysis: false,
      totalBars: 0,
      tradableBars: 0,
      excludedBars: 0,
      lastBarTime: null,
      lastTradableBarTime: null,
      issues: [
        {
          code: "NO_BARS",
          severity: "error",
          message: "Nhà cung cấp không trả về nến giá nào.",
        },
      ],
    }
  }

  const parsedBars = bars.map((bar) => ({
    bar,
    date: parseUtcTime(bar.time),
  }))

  const invalidTimestampCount = parsedBars.filter(
    (item) => item.date === null
  ).length

  if (invalidTimestampCount > 0) {
    issues.push({
      code: "INVALID_TIMESTAMP",
      severity: "error",
      message: "Có nến mang thời gian không hợp lệ.",
      count: invalidTimestampCount,
    })
  }

  const validTimeBars = parsedBars.filter(
    (
      item
    ): item is {
      bar: MarketBar
      date: Date
    } => item.date !== null
  )

  const invalidOhlcCount = bars.filter(
    (bar) => !isValidOhlc(bar)
  ).length

  if (invalidOhlcCount > 0) {
    issues.push({
      code: "INVALID_OHLC",
      severity: "error",
      message:
        "Có nến vi phạm quan hệ OHLC hoặc chứa giá không hợp lệ.",
      count: invalidOhlcCount,
    })
  }

  const timestampNumbers = validTimeBars.map(
    (item) => item.date.getTime()
  )

  const uniqueTimestampNumbers = new Set(timestampNumbers)
  const duplicateCount =
    timestampNumbers.length - uniqueTimestampNumbers.size

  if (duplicateCount > 0) {
    issues.push({
      code: "DUPLICATE_TIME",
      severity: "error",
      message: "Có nến bị trùng thời gian.",
      count: duplicateCount,
    })
  }

  let unsortedCount = 0

  for (let index = 1; index < timestampNumbers.length; index++) {
    if (
      timestampNumbers[index] <
      timestampNumbers[index - 1]
    ) {
      unsortedCount += 1
    }
  }

  if (unsortedCount > 0) {
    issues.push({
      code: "UNSORTED_TIME",
      severity: "warning",
      message: "Các nến chưa được sắp xếp từ cũ đến mới.",
      count: unsortedCount,
    })
  }

  const sortedUniqueTimes = Array.from(
    uniqueTimestampNumbers
  ).sort((a, b) => a - b)

  const expectedIntervalMs =
    intervalMinutes * ONE_MINUTE_MS

  let missingIntervalCount = 0

  for (
    let index = 1;
    index < sortedUniqueTimes.length;
    index++
  ) {
    const difference =
      sortedUniqueTimes[index] -
      sortedUniqueTimes[index - 1]

    if (difference > expectedIntervalMs) {
      missingIntervalCount += 1
    }
  }

  if (missingIntervalCount > 0) {
    issues.push({
      code: "MISSING_INTERVAL",
      severity: "warning",
      message:
        "Chuỗi giá có khoảng trống lớn hơn một nến M15.",
      count: missingIntervalCount,
    })
  }

  const receivedDate = new Date(receivedAt)
  const futureToleranceMs = 5 * ONE_MINUTE_MS

  const futureBarCount = validTimeBars.filter(
    (item) =>
      item.date.getTime() >
      receivedDate.getTime() + futureToleranceMs
  ).length

  if (futureBarCount > 0) {
    issues.push({
      code: "FUTURE_BAR",
      severity: "error",
      message: "Có nến mang thời gian ở tương lai.",
      count: futureBarCount,
    })
  }

  const tradableItems = validTimeBars.filter((item) =>
    isMvpTradableSession(item.date)
  )

  const excludedCount =
    validTimeBars.length - tradableItems.length

  if (excludedCount > 0) {
    issues.push({
      code: "OUTSIDE_TRADABLE_SESSION",
      severity: "warning",
      message:
        "Có nến nằm ngoài phiên XAU/USD đầy đủ của broker và đã bị loại khỏi phân tích.",
      count: excludedCount,
    })
  }

  const lastItem =
    validTimeBars.length > 0
      ? validTimeBars[validTimeBars.length - 1]
      : null

  const lastTradableItem =
    tradableItems.length > 0
      ? tradableItems[tradableItems.length - 1]
      : null

  let staleData = false

  // Chỉ kiểm tra độ trễ vào ngày làm việc.
  if (
    isMvpTradableSession(receivedDate) &&
    lastTradableItem
  ) {
    const age =
      receivedDate.getTime() -
      lastTradableItem.date.getTime()

    if (age > 45 * ONE_MINUTE_MS) {
      staleData = true

      issues.push({
        code: "STALE_DATA",
        severity: "warning",
        message:
          "Nến giao dịch gần nhất đã cũ hơn 45 phút.",
      })
    }
  }

  const hasError = issues.some(
    (issue) => issue.severity === "error"
  )

  const hasWarning = issues.some(
    (issue) => issue.severity === "warning"
  )

  const usableForLiveAnalysis =
    !hasError &&
    !staleData &&
    missingIntervalCount === 0 &&
    tradableItems.length > 0

  return {
    status: hasError
      ? "fail"
      : hasWarning
        ? "warning"
        : "pass",
    usableForLiveAnalysis,
    totalBars: bars.length,
    tradableBars: tradableItems.length,
    excludedBars: excludedCount,
    lastBarTime: lastItem?.bar.time ?? null,
    lastTradableBarTime:
      lastTradableItem?.bar.time ?? null,
    issues,
  }
}