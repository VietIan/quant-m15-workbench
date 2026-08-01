import type { MarketBar } from "@/types/market"

export function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(
    maximum,
    Math.max(minimum, value)
  )
}

export function emaSeries(
  values: number[],
  period: number
): Array<number | null> {
  const result = Array<number | null>(
    values.length
  ).fill(null)

  if (values.length < period) {
    return result
  }

  let seed = 0

  for (let index = 0; index < period; index++) {
    seed += values[index]
  }

  let previous = seed / period
  result[period - 1] = previous

  const multiplier = 2 / (period + 1)

  for (
    let index = period;
    index < values.length;
    index++
  ) {
    previous =
      (values[index] - previous) * multiplier +
      previous

    result[index] = previous
  }

  return result
}

export function atrSeries(
  bars: MarketBar[],
  period = 14
): Array<number | null> {
  const result = Array<number | null>(
    bars.length
  ).fill(null)

  if (bars.length < period) {
    return result
  }

  const trueRanges = bars.map((bar, index) => {
    if (index === 0) {
      return bar.high - bar.low
    }

    const previousClose = bars[index - 1].close

    return Math.max(
      bar.high - bar.low,
      Math.abs(bar.high - previousClose),
      Math.abs(bar.low - previousClose)
    )
  })

  let seed = 0

  for (let index = 0; index < period; index++) {
    seed += trueRanges[index]
  }

  let previousAtr = seed / period
  result[period - 1] = previousAtr

  for (
    let index = period;
    index < bars.length;
    index++
  ) {
    previousAtr =
      (previousAtr * (period - 1) +
        trueRanges[index]) /
      period

    result[index] = previousAtr
  }

  return result
}

export function rsiSeries(
  values: number[],
  period = 14
): Array<number | null> {
  const result = Array<number | null>(
    values.length
  ).fill(null)

  if (values.length <= period) {
    return result
  }

  let gainSum = 0
  let lossSum = 0

  for (let index = 1; index <= period; index++) {
    const change =
      values[index] - values[index - 1]

    gainSum += Math.max(change, 0)
    lossSum += Math.max(-change, 0)
  }

  let averageGain = gainSum / period
  let averageLoss = lossSum / period

  function calculateRsi(): number {
    if (averageGain === 0 && averageLoss === 0) {
      return 50
    }

    if (averageLoss === 0) {
      return 100
    }

    const relativeStrength =
      averageGain / averageLoss

    return 100 - 100 / (1 + relativeStrength)
  }

  result[period] = calculateRsi()

  for (
    let index = period + 1;
    index < values.length;
    index++
  ) {
    const change =
      values[index] - values[index - 1]

    const gain = Math.max(change, 0)
    const loss = Math.max(-change, 0)

    averageGain =
      (averageGain * (period - 1) + gain) /
      period

    averageLoss =
      (averageLoss * (period - 1) + loss) /
      period

    result[index] = calculateRsi()
  }

  return result
}

export function latestValue(
  values: Array<number | null>
): number {
  for (
    let index = values.length - 1;
    index >= 0;
    index--
  ) {
    const value = values[index]

    if (value !== null) {
      return value
    }
  }

  throw new Error(
    "Không tìm thấy giá trị chỉ báo hợp lệ."
  )
}

export function percentileRank(
  values: number[],
  currentValue: number
): number {
  if (values.length === 0) {
    return 50
  }

  const belowOrEqual = values.filter(
    (value) => value <= currentValue
  ).length

  return (belowOrEqual / values.length) * 100
}