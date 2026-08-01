import type { MarketBar } from "@/types/market"
import { analyzeXauUsdM15 } from "@/lib/quant/engine"

// ============================================================
// CONFIG — tất cả magic number nằm ở đây
// ============================================================

export const BACKTEST_CONFIG = {
  // Cần tối thiểu bao nhiêu nến quá khứ trước khi tạo candidate
  minLookbackBars: 220,
  // Rolling window tối đa khi truyền vào engine (performance)
  maxWindowBars: 1000,
  // Sau bao nhiêu nến mà không fill thì unfilled
  maxPendingBars: 16,
  // Sau khi fill, giữ tối đa bao nhiêu nến
  maxHoldBars: 32,
  // Đánh giá tín hiệu mỗi n nến (giảm overlap)
  signalEveryNBars: 4,
  // Ngưỡng gating candidate vào backtest
  minZoneQualityScore: 60,
  minFillScore: 40,
  maxAdverseScore: 55,
  // Chi phí nghiên cứu mỗi lệnh đã fill (tính bằng R)
  researchCostR: 0.08,
  modelVersion: "quant-m15-v0.1",
} as const

// ============================================================
// TYPES
// ============================================================

export type TradeOutcome =
  | "target_hit"
  | "stop_hit"
  | "timeout"
  | "unfilled"

export type BacktestTrade = {
  signalIndex: number
  signalBarTime: string
  side: "buy-limit" | "sell-limit"
  entry: number
  stopLoss: number
  target: number
  fillIndex: number | null
  fillBarTime: string | null
  exitIndex: number | null
  exitBarTime: string | null
  exitPrice: number | null
  outcome: TradeOutcome
  grossR: number | null
  netR: number | null
  ambiguous: boolean
  pendingBars: number | null
  holdingBars: number | null
  // Scores tại thời điểm tạo signal
  zoneQualityScore: number
  fillScore: number
  adverseSelectionScore: number
  riskDistance: number
}

export type BacktestGroupMetrics = {
  candidateCount: number
  filledCount: number
  unfilledCount: number
  fillRate: number | null
  winCount: number
  lossCount: number
  targetHitCount: number
  stopHitCount: number
  timeoutCount: number
  ambiguousCount: number
  winRate: number | null
  grossExpectancyR: number | null
  netExpectancyR: number | null
  totalGrossR: number
  totalNetR: number
  profitFactor: number | null
  maxDrawdownR: number
  longestWinStreak: number
  longestLossStreak: number
  avgHoldingBars: number | null
  avgPendingBars: number | null
}

export type BacktestResult = {
  modelVersion: string
  configHash: string
  sampleStartTime: string | null
  sampleEndTime: string | null
  barsUsed: number
  candiadatesTotal: number
  researchCostR: number
  disclaimer: string
  total: BacktestGroupMetrics
  buyLimit: BacktestGroupMetrics
  sellLimit: BacktestGroupMetrics
  trades: BacktestTrade[]
  ambiguousTrades: number
  insufficientDataReason: string | null
}

// ============================================================
// HELPERS
// ============================================================

function safeDiv(
  numerator: number,
  denominator: number
): number | null {
  if (
    denominator === 0 ||
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator)
  ) {
    return null
  }

  const result = numerator / denominator

  if (!Number.isFinite(result)) {
    return null
  }

  return result
}

function round(value: number, precision = 4): number {
  const multiplier = 10 ** precision
  return Math.round(value * multiplier) / multiplier
}

function computeMetrics(trades: BacktestTrade[]): BacktestGroupMetrics {
  const filled = trades.filter(
    (t) => t.outcome !== "unfilled"
  )
  const wins = filled.filter((t) => t.grossR !== null && t.grossR > 0)
  const losses = filled.filter(
    (t) => t.grossR !== null && t.grossR <= 0
  )

  const totalGrossR = filled
    .filter((t) => t.grossR !== null)
    .reduce((sum, t) => sum + (t.grossR ?? 0), 0)

  const totalNetR = filled
    .filter((t) => t.netR !== null)
    .reduce((sum, t) => sum + (t.netR ?? 0), 0)

  const fillRate = safeDiv(filled.length, trades.length)
  const winRate = safeDiv(wins.length, filled.length)

  const grossExpectancyR = safeDiv(totalGrossR, filled.length)
  const netExpectancyR = safeDiv(totalNetR, filled.length)

  // Profit factor: tổng win R / tổng |loss R|
  const grossWinR = wins.reduce(
    (sum, t) => sum + (t.grossR ?? 0),
    0
  )
  const grossLossR = losses.reduce(
    (sum, t) => sum + Math.abs(t.grossR ?? 0),
    0
  )

  const profitFactor =
    grossLossR === 0
      ? wins.length > 0
        ? null // Không có loss → không tính được PF có nghĩa
        : null
      : safeDiv(grossWinR, grossLossR)

  // Max drawdown: chuỗi giảm R liên tục
  let maxDrawdownR = 0
  let currentDrawdown = 0

  for (const trade of filled) {
    const r = trade.grossR ?? 0

    if (r < 0) {
      currentDrawdown += Math.abs(r)
      maxDrawdownR = Math.max(maxDrawdownR, currentDrawdown)
    } else {
      currentDrawdown = 0
    }
  }

  // Streak
  let longestWinStreak = 0
  let longestLossStreak = 0
  let currentWin = 0
  let currentLoss = 0

  for (const trade of filled) {
    const r = trade.grossR ?? 0

    if (r > 0) {
      currentWin++
      currentLoss = 0
      longestWinStreak = Math.max(longestWinStreak, currentWin)
    } else {
      currentLoss++
      currentWin = 0
      longestLossStreak = Math.max(longestLossStreak, currentLoss)
    }
  }

  const avgHoldingBars =
    filled.length > 0
      ? safeDiv(
          filled.reduce(
            (sum, t) => sum + (t.holdingBars ?? 0),
            0
          ),
          filled.length
        )
      : null

  const avgPendingBars =
    filled.length > 0
      ? safeDiv(
          filled.reduce(
            (sum, t) => sum + (t.pendingBars ?? 0),
            0
          ),
          filled.length
        )
      : null

  return {
    candidateCount: trades.length,
    filledCount: filled.length,
    unfilledCount: trades.length - filled.length,
    fillRate: fillRate !== null ? round(fillRate, 4) : null,
    winCount: wins.length,
    lossCount: losses.length,
    targetHitCount: filled.filter(
      (t) => t.outcome === "target_hit"
    ).length,
    stopHitCount: filled.filter(
      (t) => t.outcome === "stop_hit"
    ).length,
    timeoutCount: filled.filter(
      (t) => t.outcome === "timeout"
    ).length,
    ambiguousCount: filled.filter((t) => t.ambiguous).length,
    winRate: winRate !== null ? round(winRate, 4) : null,
    grossExpectancyR:
      grossExpectancyR !== null ? round(grossExpectancyR, 4) : null,
    netExpectancyR:
      netExpectancyR !== null ? round(netExpectancyR, 4) : null,
    totalGrossR: round(totalGrossR, 4),
    totalNetR: round(totalNetR, 4),
    profitFactor:
      profitFactor !== null ? round(profitFactor, 4) : null,
    maxDrawdownR: round(maxDrawdownR, 4),
    longestWinStreak,
    longestLossStreak,
    avgHoldingBars:
      avgHoldingBars !== null ? round(avgHoldingBars, 2) : null,
    avgPendingBars:
      avgPendingBars !== null ? round(avgPendingBars, 2) : null,
  }
}

function configHash(): string {
  const cfg = BACKTEST_CONFIG
  return [
    cfg.minLookbackBars,
    cfg.maxPendingBars,
    cfg.maxHoldBars,
    cfg.signalEveryNBars,
    cfg.minZoneQualityScore,
    cfg.minFillScore,
    cfg.maxAdverseScore,
    cfg.researchCostR,
    cfg.modelVersion,
  ].join("_")
}

// ============================================================
// CORE BACKTEST
// ============================================================

export function runBacktest(
  allBars: MarketBar[]
): BacktestResult {
  const cfg = BACKTEST_CONFIG
  const allTrades: BacktestTrade[] = []

  // Cần ít nhất minLookback + 1 để bắt đầu
  if (allBars.length < cfg.minLookbackBars + 1) {
    return {
      modelVersion: cfg.modelVersion,
      configHash: configHash(),
      sampleStartTime: null,
      sampleEndTime: null,
      barsUsed: allBars.length,
      candiadatesTotal: 0,
      researchCostR: cfg.researchCostR,
      disclaimer:
        "Chi phí 0.08R là giả định nghiên cứu, không phải spread/slippage thật của XM.",
      total: computeMetrics([]),
      buyLimit: computeMetrics([]),
      sellLimit: computeMetrics([]),
      trades: [],
      ambiguousTrades: 0,
      insufficientDataReason: `Cần ít nhất ${cfg.minLookbackBars + 1} nến tradable. Hiện có ${allBars.length}.`,
    }
  }

  // nextAllowedIndex riêng cho buy và sell
  let nextAllowedBuy = cfg.minLookbackBars
  let nextAllowedSell = cfg.minLookbackBars

  const sampleStartTime =
    allBars[cfg.minLookbackBars]?.time ?? null
  const sampleEndTime = allBars.at(-1)?.time ?? null

  for (
    let signalIndex = cfg.minLookbackBars;
    signalIndex < allBars.length - 1; // Cần ít nhất 1 nến sau signal để check fill
    signalIndex += cfg.signalEveryNBars
  ) {
    // Rolling window: chỉ truyền bars quá khứ, không bao gồm nến signal
    const windowStart = Math.max(
      0,
      signalIndex - cfg.maxWindowBars
    )
    // ANTI-LOOKAHEAD: bars[0..signalIndex-1], không bao gồm bar signal
    const historicBars = allBars.slice(windowStart, signalIndex)

    if (historicBars.length < cfg.minLookbackBars) {
      continue
    }

    let analysis: ReturnType<typeof analyzeXauUsdM15>

    try {
      analysis = analyzeXauUsdM15(historicBars, true)
    } catch {
      // Không đủ dữ liệu
      continue
    }

    for (const [side, plan] of [
      ["buy-limit", analysis.plans.buyLimit],
      ["sell-limit", analysis.plans.sellLimit],
    ] as const) {
      const isBuy = side === "buy-limit"

      // Kiểm tra nextAllowed
      if (signalIndex < (isBuy ? nextAllowedBuy : nextAllowedSell)) {
        continue
      }

      // Gating conditions
      if (plan.invalidReasons.length > 0) continue
      if (plan.zoneQualityScore < cfg.minZoneQualityScore) continue
      if (plan.fillScore < cfg.minFillScore) continue
      if (plan.adverseSelectionScore > cfg.maxAdverseScore) continue
      if (
        !Number.isFinite(plan.entry) ||
        !Number.isFinite(plan.stopLoss) ||
        !Number.isFinite(plan.target)
      )
        continue
      if (plan.riskDistance <= 0) continue

      // Validate vị trí entry so với giá hiện tại
      const signalBar = allBars[signalIndex]!
      const currentPrice = signalBar.close

      if (isBuy && plan.entry >= currentPrice) {
        // Buy Limit phải nằm phía dưới giá hiện tại
        continue
      }
      if (!isBuy && plan.entry <= currentPrice) {
        // Sell Limit phải nằm phía trên giá hiện tại
        continue
      }

      // Nếu entry đã bị xuyên qua trước khi plan xuất hiện → invalid
      // (đây là bar signal, giá close đã hơn entry cho buy hoặc thấp hơn cho sell)
      // Kiểm tra đã thực hiện ở trên.

      // Tạo candidate trade
      const candidate: BacktestTrade = {
        signalIndex,
        signalBarTime: signalBar.time,
        side,
        entry: plan.entry,
        stopLoss: plan.stopLoss,
        target: plan.target,
        fillIndex: null,
        fillBarTime: null,
        exitIndex: null,
        exitBarTime: null,
        exitPrice: null,
        outcome: "unfilled",
        grossR: null,
        netR: null,
        ambiguous: false,
        pendingBars: null,
        holdingBars: null,
        zoneQualityScore: plan.zoneQualityScore,
        fillScore: plan.fillScore,
        adverseSelectionScore: plan.adverseSelectionScore,
        riskDistance: plan.riskDistance,
      }

      // --- Pending phase: tìm fill từ nến signalIndex+1 ---
      let filled = false
      let fillIndex = -1

      for (
        let pi = signalIndex + 1;
        pi <= signalIndex + cfg.maxPendingBars &&
        pi < allBars.length;
        pi++
      ) {
        const pendingBar = allBars[pi]!

        // Buy Limit fill: low <= entry <= high (price touched entry from above)
        // Sell Limit fill: low <= entry <= high (price touched entry from below)
        const touched =
          pendingBar.low <= plan.entry &&
          pendingBar.high >= plan.entry

        if (touched) {
          filled = true
          fillIndex = pi
          candidate.fillIndex = pi
          candidate.fillBarTime = pendingBar.time
          candidate.pendingBars = pi - signalIndex

          // Kiểm tra nếu cùng nến fill đồng thời chạm SL
          const hitSl = isBuy
            ? pendingBar.low <= plan.stopLoss
            : pendingBar.high >= plan.stopLoss

          if (hitSl) {
            // Fill và dính SL ngay cùng nến → thua, ambiguous
            candidate.ambiguous = true
            candidate.outcome = "stop_hit"
            candidate.exitIndex = pi
            candidate.exitBarTime = pendingBar.time
            candidate.exitPrice = plan.stopLoss
            candidate.holdingBars = 0
            candidate.grossR = -1
            candidate.netR = -1 - cfg.researchCostR
          }

          break
        }
      }

      if (!filled) {
        candidate.outcome = "unfilled"
        allTrades.push(candidate)

        // Không block cùng phía vì unfilled — có thể thử signal mới
        continue
      }

      // Nếu đã bị SL ngay khi fill
      if (candidate.outcome === "stop_hit") {
        allTrades.push(candidate)
        if (isBuy) {
          nextAllowedBuy = fillIndex + 1
        } else {
          nextAllowedSell = fillIndex + 1
        }
        continue
      }

      // Block cùng phía khi có trade đang pending/open
      if (isBuy) {
        nextAllowedBuy = fillIndex + cfg.maxHoldBars + 1
      } else {
        nextAllowedSell = fillIndex + cfg.maxHoldBars + 1
      }

      // --- Hold phase: theo dõi SL/TP từ fillIndex+1 ---
      let exited = false

      for (
        let hi = fillIndex + 1;
        hi <= fillIndex + cfg.maxHoldBars && hi < allBars.length;
        hi++
      ) {
        const holdBar = allBars[hi]!

        const hitTarget = isBuy
          ? holdBar.high >= plan.target
          : holdBar.low <= plan.target

        const hitSl = isBuy
          ? holdBar.low <= plan.stopLoss
          : holdBar.high >= plan.stopLoss

        if (hitSl && hitTarget) {
          // Intrabar ambiguity: tính SL trước (bảo thủ)
          candidate.ambiguous = true
          candidate.outcome = "stop_hit"
          candidate.exitIndex = hi
          candidate.exitBarTime = holdBar.time
          candidate.exitPrice = plan.stopLoss
          candidate.holdingBars = hi - fillIndex
          candidate.grossR = -1
          candidate.netR = -1 - cfg.researchCostR
          exited = true
          break
        }

        if (hitSl) {
          candidate.outcome = "stop_hit"
          candidate.exitIndex = hi
          candidate.exitBarTime = holdBar.time
          candidate.exitPrice = plan.stopLoss
          candidate.holdingBars = hi - fillIndex
          candidate.grossR = -1
          candidate.netR = -1 - cfg.researchCostR
          exited = true
          break
        }

        if (hitTarget) {
          candidate.outcome = "target_hit"
          candidate.exitIndex = hi
          candidate.exitBarTime = holdBar.time
          candidate.exitPrice = plan.target
          candidate.holdingBars = hi - fillIndex
          const rr = plan.rewardRisk
          candidate.grossR = rr
          candidate.netR = rr - cfg.researchCostR
          exited = true
          break
        }
      }

      if (!exited) {
        // Timeout: thoát tại close của nến cuối hold
        const lastHoldIndex = Math.min(
          fillIndex + cfg.maxHoldBars,
          allBars.length - 1
        )
        const lastHoldBar = allBars[lastHoldIndex]!

        candidate.outcome = "timeout"
        candidate.exitIndex = lastHoldIndex
        candidate.exitBarTime = lastHoldBar.time
        candidate.exitPrice = lastHoldBar.close
        candidate.holdingBars = lastHoldIndex - fillIndex

        const grossR = isBuy
          ? (lastHoldBar.close - plan.entry) / plan.riskDistance
          : (plan.entry - lastHoldBar.close) / plan.riskDistance

        candidate.grossR = round(grossR, 4)
        candidate.netR = round(grossR - cfg.researchCostR, 4)
      }

      allTrades.push(candidate)
    }
  }

  const buyTrades = allTrades.filter(
    (t) => t.side === "buy-limit"
  )
  const sellTrades = allTrades.filter(
    (t) => t.side === "sell-limit"
  )

  return {
    modelVersion: cfg.modelVersion,
    configHash: configHash(),
    sampleStartTime,
    sampleEndTime,
    barsUsed: allBars.length,
    candiadatesTotal: allTrades.length,
    researchCostR: cfg.researchCostR,
    disclaimer:
      "Chi phí 0.08R là giả định nghiên cứu, không phải spread/slippage thật của XM. Kết quả mô phỏng trên dữ liệu tham chiếu Twelve Data composite-mid, không phải execution XM thực tế.",
    total: computeMetrics(allTrades),
    buyLimit: computeMetrics(buyTrades),
    sellLimit: computeMetrics(sellTrades),
    trades: allTrades,
    ambiguousTrades: allTrades.filter((t) => t.ambiguous).length,
    insufficientDataReason: null,
  }
}
