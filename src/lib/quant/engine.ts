import {
  atrSeries,
  clamp,
  emaSeries,
  latestValue,
  percentileRank,
  rsiSeries,
} from "@/lib/quant/indicators"
import type { MarketBar } from "@/types/market"

type MarketRegime =
  | "uptrend"
  | "downtrend"
  | "range"

type LimitSide =
  | "buy-limit"
  | "sell-limit"

type Pivot = {
  index: number
  price: number
}

export type LimitPlan = {
  side: LimitSide

  state:
    | "invalid"
    | "observe"
    | "armed"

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
  modelVersion: "quant-m15-v0.1"
  calibrated: false
  researchOnly: true

  symbol: "XAU/USD"
  timeframe: "15min"
  barCount: number
  latestBarTime: string
  currentPrice: number

  indicators: {
    ema20: number
    ema50: number
    ema200: number
    atr14: number
    rsi14: number
    volatilityPercentile: number
  }

  regime: {
    type: MarketRegime
    strengthScore: number
  }

  plans: {
    buyLimit: LimitPlan
    sellLimit: LimitPlan
  }

  warnings: string[]
}

function round(
  value: number,
  precision = 5
): number {
  const multiplier = 10 ** precision

  return (
    Math.round(value * multiplier) /
    multiplier
  )
}

function findPivots(
  bars: MarketBar[],
  side: "low" | "high",
  left = 2,
  right = 2
): Pivot[] {
  const pivots: Pivot[] = []
  const start = Math.max(
    left,
    bars.length - 240
  )

  for (
    let index = start;
    index < bars.length - right;
    index++
  ) {
    const price =
      side === "low"
        ? bars[index].low
        : bars[index].high

    let isPivot = true

    for (
      let offset = 1;
      offset <= left;
      offset++
    ) {
      const comparison =
        side === "low"
          ? bars[index - offset].low
          : bars[index - offset].high

      if (
        side === "low"
          ? comparison < price
          : comparison > price
      ) {
        isPivot = false
      }
    }

    for (
      let offset = 1;
      offset <= right;
      offset++
    ) {
      const comparison =
        side === "low"
          ? bars[index + offset].low
          : bars[index + offset].high

      if (
        side === "low"
          ? comparison < price
          : comparison > price
      ) {
        isPivot = false
      }
    }

    if (isPivot) {
      pivots.push({
        index,
        price,
      })
    }
  }

  return pivots
}

function selectPivot(
  bars: MarketBar[],
  side: LimitSide,
  currentPrice: number,
  atr: number
): Pivot {
  const isBuy = side === "buy-limit"

  const pivots = findPivots(
    bars,
    isBuy ? "low" : "high"
  )

  const candidates = pivots.filter((pivot) =>
    isBuy
      ? pivot.price < currentPrice
      : pivot.price > currentPrice
  )

  candidates.sort((first, second) => {
    const firstDistance = Math.abs(
      currentPrice - first.price
    )

    const secondDistance = Math.abs(
      currentPrice - second.price
    )

    return firstDistance - secondDistance
  })

  if (candidates[0]) {
    return candidates[0]
  }

  return {
    index: bars.length - 1,
    price: isBuy
      ? currentPrice - atr * 0.5
      : currentPrice + atr * 0.5,
  }
}

type BuildPlanInput = {
  bars: MarketBar[]
  side: LimitSide
  currentPrice: number
  atr: number
  rsi: number
  regime: MarketRegime
  volatilityPercentile: number
  marketOpen: boolean
}

function buildLimitPlan({
  bars,
  side,
  currentPrice,
  atr,
  rsi,
  regime,
  volatilityPercentile,
  marketOpen,
}: BuildPlanInput): LimitPlan {
  const isBuy = side === "buy-limit"

  const pivot = selectPivot(
    bars,
    side,
    currentPrice,
    atr
  )

  const entry = isBuy
    ? Math.min(
        pivot.price,
        currentPrice - atr * 0.15
      )
    : Math.max(
        pivot.price,
        currentPrice + atr * 0.15
      )

  const zoneHalfWidth = atr * 0.18

  const zoneLow = entry - zoneHalfWidth
  const zoneHigh = entry + zoneHalfWidth

  const stopLoss = isBuy
    ? zoneLow - atr * 0.55
    : zoneHigh + atr * 0.55

  const riskDistance = Math.abs(
    entry - stopLoss
  )

  const target = isBuy
    ? entry + riskDistance * 1.8
    : entry - riskDistance * 1.8

  const rewardRisk =
    Math.abs(target - entry) / riskDistance

  const distanceAtr =
    Math.abs(currentPrice - entry) / atr

  const ageBars =
    bars.length - 1 - pivot.index

  const recencyScore = clamp(
    100 - ageBars * 1.1,
    0,
    100
  )

  const laterBars = bars.slice(
    pivot.index + 1
  )

  const touchCount = laterBars.filter(
    (bar) =>
      bar.low <= zoneHigh &&
      bar.high >= zoneLow
  ).length

  const freshnessScore =
    touchCount === 0
      ? 100
      : touchCount === 1
        ? 65
        : touchCount === 2
          ? 35
          : 0

  const rejectionBars = bars.slice(
    pivot.index + 1,
    pivot.index + 13
  )

  const rejectionMove =
    rejectionBars.length === 0
      ? 0
      : isBuy
        ? Math.max(
            ...rejectionBars.map(
              (bar) => bar.high
            )
          ) - entry
        : entry -
          Math.min(
            ...rejectionBars.map(
              (bar) => bar.low
            )
          )

  const rejectionScore = clamp(
    (rejectionMove / (atr * 1.5)) * 100,
    0,
    100
  )

  const invalidReasons: string[] = []

  if (ageBars > 96) {
    invalidReasons.push(
      `Vùng đã quá cũ: ${ageBars} nến.`
    )
  }

  if (touchCount > 2) {
    invalidReasons.push(
      `Vùng đã bị kiểm tra ${touchCount} lần.`
    )
  }

  let zoneQualityScore = clamp(
    rejectionScore * 0.4 +
      freshnessScore * 0.35 +
      recencyScore * 0.25,
    0,
    100
  )

  if (invalidReasons.length > 0) {
    zoneQualityScore = Math.min(
      zoneQualityScore,
      20
    )
  }

  const distanceFillScore = clamp(
    100 - distanceAtr * 28,
    5,
    95
  )

  const fillScore = clamp(
    distanceFillScore * 0.75 +
      volatilityPercentile * 0.25,
    0,
    100
  )

  const trendConflict =
    (isBuy && regime === "downtrend") ||
    (!isBuy && regime === "uptrend")

  const trendAligned =
    (isBuy && regime === "uptrend") ||
    (!isBuy && regime === "downtrend")

  let adverseSelectionScore =
    (100 - zoneQualityScore) * 0.35

  if (trendConflict) {
    adverseSelectionScore = Math.max(
      adverseSelectionScore + 35,
      65
    )
  }

  if (volatilityPercentile >= 80) {
    adverseSelectionScore += 18
  }

  if (
    (isBuy && rsi < 30) ||
    (!isBuy && rsi > 70)
  ) {
    adverseSelectionScore += 10
  }

  if (invalidReasons.length > 0) {
    adverseSelectionScore = 100
  }

  adverseSelectionScore = clamp(
    adverseSelectionScore,
    0,
    100
  )

  const evidence: string[] = []
  const risks: string[] = []

  evidence.push(
    `Vùng hình thành từ pivot cách đây ${ageBars} nến.`
  )

  evidence.push(
    `Phản ứng rời vùng đạt ${round(rejectionMove / atr, 2)} ATR.`
  )

  if (trendAligned) {
    evidence.push(
      "Hướng lệnh cùng chiều chế độ thị trường."
    )
  }

  if (trendConflict) {
    risks.push(
      "Lệnh đang ngược chế độ thị trường."
    )
  }

  if (!marketOpen) {
    risks.push(
      "Thị trường hiện đang đóng cửa."
    )
  }

  risks.push(...invalidReasons)

  const state =
    invalidReasons.length > 0
      ? "invalid"
      : distanceAtr <= 1.5 && zoneQualityScore >= 50
        ? "armed"
        : "observe"

  return {
    side,
    state,

    entry: round(entry),
    zoneLow: round(zoneLow),
    zoneHigh: round(zoneHigh),
    stopLoss: round(stopLoss),
    target: round(target),

    riskDistance: round(riskDistance),
    rewardRisk: round(rewardRisk, 2),
    distanceAtr: round(distanceAtr, 2),

    zoneQualityScore: round(
      zoneQualityScore,
      1
    ),

    fillScore: round(fillScore, 1),

    adverseSelectionScore: round(
      adverseSelectionScore,
      1
    ),

    // Khóa cho đến khi có backtest và calibration.
    winRateProxy: null,
    expectancyRProxy: null,

    invalidReasons,
    evidence,
    risks,
  }
}

export function analyzeXauUsdM15(
  bars: MarketBar[],
  marketOpen: boolean
): QuantAnalysis {
  if (bars.length < 220) {
    throw new Error(
      "Cần ít nhất 220 nến M15 để chạy lõi Quant."
    )
  }

  const closes = bars.map((bar) => bar.close)

  const ema20Values = emaSeries(closes, 20)
  const ema50Values = emaSeries(closes, 50)
  const ema200Values = emaSeries(closes, 200)
  const atr14Values = atrSeries(bars, 14)
  const rsi14Values = rsiSeries(closes, 14)

  const ema20 = latestValue(ema20Values)
  const ema50 = latestValue(ema50Values)
  const ema200 = latestValue(ema200Values)
  const atr14 = latestValue(atr14Values)
  const rsi14 = latestValue(rsi14Values)

  const latestBar = bars.at(-1)!

  const recentAtrValues = atr14Values
    .slice(-200)
    .filter(
      (value): value is number =>
        value !== null
    )

  const volatilityPercentile =
    percentileRank(recentAtrValues, atr14)

  let regime: MarketRegime = "range"

  if (
    latestBar.close > ema20 &&
    ema20 > ema50 &&
    ema50 > ema200
  ) {
    regime = "uptrend"
  }

  if (
    latestBar.close < ema20 &&
    ema20 < ema50 &&
    ema50 < ema200
  ) {
    regime = "downtrend"
  }

  const strengthScore = clamp(
    (Math.abs(ema20 - ema50) / atr14) *
      45,
    0,
    100
  )

  return {
    modelVersion: "quant-m15-v0.1",
    calibrated: false,
    researchOnly: true,

    symbol: "XAU/USD",
    timeframe: "15min",
    barCount: bars.length,
    latestBarTime: latestBar.time,
    currentPrice: round(latestBar.close),

    indicators: {
      ema20: round(ema20),
      ema50: round(ema50),
      ema200: round(ema200),
      atr14: round(atr14),
      rsi14: round(rsi14, 2),
      volatilityPercentile: round(
        volatilityPercentile,
        1
      ),
    },

    regime: {
      type: regime,
      strengthScore: round(
        strengthScore,
        1
      ),
    },

    plans: {
      buyLimit: buildLimitPlan({
        bars,
        side: "buy-limit",
        currentPrice: latestBar.close,
        atr: atr14,
        rsi: rsi14,
        regime,
        volatilityPercentile,
        marketOpen,
      }),

      sellLimit: buildLimitPlan({
        bars,
        side: "sell-limit",
        currentPrice: latestBar.close,
        atr: atr14,
        rsi: rsi14,
        regime,
        volatilityPercentile,
        marketOpen,
      }),
    },

   warnings: [
  "Điểm số hiện là heuristic chưa hiệu chỉnh bằng dữ liệu khớp lệnh.",
  "Win rate và expectancy đang bị khóa cho đến khi hoàn thành backtest và calibration.",
  "Nguồn Twelve Data là composite mid, không có bid/ask thực tế của XM.",
],
  }
}