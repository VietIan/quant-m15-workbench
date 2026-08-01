export type MarketBar = {
  time: string
  open: number
  high: number
  low: number
  close: number
}

export type MarketDataQualitySeverity =
  | "info"
  | "warning"
  | "error"

export type MarketDataQualityCode =
  | "NO_BARS"
  | "INVALID_TIMESTAMP"
  | "INVALID_OHLC"
  | "DUPLICATE_TIME"
  | "UNSORTED_TIME"
  | "MISSING_INTERVAL"
  | "FUTURE_BAR"
  | "OUTSIDE_TRADABLE_SESSION"
  | "STALE_DATA"

export type MarketDataQualityIssue = {
  code: MarketDataQualityCode
  severity: MarketDataQualitySeverity
  message: string
  count?: number
}

export type MarketDataQualityReport = {
  status: "pass" | "warning" | "fail"
  usableForLiveAnalysis: boolean
  totalBars: number
  tradableBars: number
  excludedBars: number
  lastBarTime: string | null
  lastTradableBarTime: string | null
  issues: MarketDataQualityIssue[]
}