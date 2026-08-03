export const GOLD_MARKET_TIMEZONE =
  "America/New_York"

const marketTimeFormatter =
  new Intl.DateTimeFormat("en-US", {
    timeZone: GOLD_MARKET_TIMEZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })

const weekdayNumber: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
}

export function parseUtcMarketTime(
  time: string
): Date | null {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

  const hasTimezone =
    normalized.endsWith("Z") ||
    /[+-]\d{2}:\d{2}$/.test(normalized)

  const date = new Date(
    hasTimezone ? normalized : `${normalized}Z`
  )

  return Number.isNaN(date.getTime()) ? null : date
}

function getNewYorkTime(date: Date) {
  const parts =
    marketTimeFormatter.formatToParts(date)

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  )

  const weekday =
    weekdayNumber[values.weekday] ?? 7

  const hour = Number(values.hour)
  const minute = Number(values.minute)

  return {
    weekday,
    minuteOfDay: hour * 60 + minute,
  }
}

/**
 * Profile giao dịch XAU/USD tạm thời:
 *
 * - Chủ Nhật: mở từ 18:00 New York.
 * - Thứ Hai–Thứ Năm:
 *   hoạt động đến 17:00,
 *   nghỉ 17:15–17:45,
 *   mở lại từ 18:00.
 * - Thứ Sáu: đóng sau 17:00.
 * - Thứ Bảy: đóng cửa.
 *
 * America/New_York tự xử lý DST:
 * - Mùa hè 17:00 NY = 21:00 UTC.
 * - Mùa đông 17:00 NY = 22:00 UTC.
 */
export function isXmGoldM15BarTradable(
  barTime: Date
): boolean {
  const marketTime = getNewYorkTime(barTime)

  const marketCloseMinute = 17 * 60
  const marketReopenMinute = 18 * 60

  switch (marketTime.weekday) {
    case 7:
      // Chủ Nhật mở cửa từ 18:00.
      return (
        marketTime.minuteOfDay >=
        marketReopenMinute
      )

    case 1:
    case 2:
    case 3:
    case 4:
      // Thứ Hai đến Thứ Năm:
      // đóng/bảo trì từ 17:00 (phút 1020) đến 18:00 (phút 1080).
      // Nến 17:00 đại diện cho khoảng 17:00-17:15 -> non-tradable.
      return (
        marketTime.minuteOfDay <
          marketCloseMinute ||
        marketTime.minuteOfDay >=
          marketReopenMinute
      )

    case 5:
      // Thứ Sáu đóng hẳn sau 17:00.
      return (
        marketTime.minuteOfDay <
        marketCloseMinute
      )

    default:
      // Thứ Bảy.
      return false
  }
}

export function isClosedM15Bar(
  barTime: Date,
  receivedAt: Date,
  bufferMs = 30_000
): boolean {
  const closeTime =
    barTime.getTime() + 15 * 60_000

  return (
    closeTime + bufferMs <= receivedAt.getTime()
  )
}