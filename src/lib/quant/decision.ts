import type { LimitPlan, QuantAnalysis } from "@/lib/quant/engine"

export type DecisionVerdict =
  | "BUY_LIMIT"
  | "SELL_LIMIT"
  | "NO_TRADE"

export type QuantDecision = {
  verdict: DecisionVerdict
  recommendedPlan: LimitPlan | null
  primaryReason: string
  secondaryReasons: string[]
  invalidationCondition: string | null
  scoreSummary: {
    zoneQualityScore: number
    fillScore: number
    adverseSelectionScore: number
    totalScore: number
  } | null
  expiresAt: string | null
}

const MIN_ZONE_QUALITY = 60
const MIN_FILL_SCORE = 40
const MAX_ADVERSE_SELECTION = 55
const MIN_REWARD_RISK = 1.5

function evaluateCompositeScore(plan: LimitPlan): number {
  return (
    plan.zoneQualityScore * 0.45 +
    plan.fillScore * 0.35 +
    (100 - plan.adverseSelectionScore) * 0.2
  )
}

function calculateExpiryTime(
  latestBarTime: string,
  ageBars: number
): string {
  const barDate = new Date(
    latestBarTime.includes("T")
      ? latestBarTime
      : `${latestBarTime.replace(" ", "T")}Z`
  )

  // Mỗi plan hết hạn sau 96 nến M15 (24 giờ) trừ tuổi nến hiện tại
  const remainingBars = Math.max(0, 96 - ageBars)
  const expiryMs = barDate.getTime() + remainingBars * 15 * 60_000

  return new Date(expiryMs).toISOString()
}

export function buildQuantDecision(
  analysis: QuantAnalysis,
  marketOpen: boolean
): QuantDecision {
  const { buyLimit, sellLimit } = analysis.plans
  const currentPrice = analysis.currentPrice

  function isEligible(plan: LimitPlan): boolean {
    if (plan.invalidReasons.length > 0) return false
    if (plan.zoneQualityScore < MIN_ZONE_QUALITY) return false
    if (plan.fillScore < MIN_FILL_SCORE) return false
    if (plan.adverseSelectionScore > MAX_ADVERSE_SELECTION) return false
    if (plan.rewardRisk < MIN_REWARD_RISK) return false
    return true
  }

  const buyEligible = isEligible(buyLimit)
  const sellEligible = isEligible(sellLimit)

  if (!buyEligible && !sellEligible) {
    const reasons: string[] = []

    if (!marketOpen) {
      reasons.push("Thị trường hiện ngoài phiên giao dịch.")
    }

    if (buyLimit.zoneQualityScore < MIN_ZONE_QUALITY && sellLimit.zoneQualityScore < MIN_ZONE_QUALITY) {
      reasons.push(
        `Chất lượng vùng giá chưa đạt ngưỡng tối thiểu (${MIN_ZONE_QUALITY}/100).`
      )
    }

    if (
      buyLimit.adverseSelectionScore > MAX_ADVERSE_SELECTION &&
      sellLimit.adverseSelectionScore > MAX_ADVERSE_SELECTION
    ) {
      reasons.push(
        `Rủi ro bị chọn ngược (adverse selection) quá cao (> ${MAX_ADVERSE_SELECTION}/100).`
      )
    }

    if (reasons.length === 0) {
      reasons.push(
        "Chưa xuất hiện thiết lập vùng giá đủ bằng chứng ủng hộ."
      )
    }

    return {
      verdict: "NO_TRADE",
      recommendedPlan: null,
      primaryReason:
        !marketOpen
          ? "Thị trường ngoài phiên — Giữ nguyên trạng thái đứng ngoài."
          : "Chưa có vùng giá đạt tiêu chuẩn an toàn định lượng.",
      secondaryReasons: [
        ...reasons,
        `Yêu cầu tối thiểu: Điểm vùng ≥ ${MIN_ZONE_QUALITY}, Điểm khớp ≥ ${MIN_FILL_SCORE}, Rủi ro bị chọn ngược ≤ ${MAX_ADVERSE_SELECTION}, R:R ≥ ${MIN_REWARD_RISK}R.`,
      ],
      invalidationCondition:
        "Kiên nhẫn chờ nến đóng tạo pivot mới hoặc vùng tích lũy rõ ràng.",
      scoreSummary: null,
      expiresAt: null,
    }
  }

  // Chọn plan có điểm tổng hợp tốt hơn
  let chosenPlan: LimitPlan
  let verdict: DecisionVerdict

  if (buyEligible && sellEligible) {
    const buyScore = evaluateCompositeScore(buyLimit)
    const sellScore = evaluateCompositeScore(sellLimit)

    if (buyScore >= sellScore) {
      chosenPlan = buyLimit
      verdict = "BUY_LIMIT"
    } else {
      chosenPlan = sellLimit
      verdict = "SELL_LIMIT"
    }
  } else if (buyEligible) {
    chosenPlan = buyLimit
    verdict = "BUY_LIMIT"
  } else {
    chosenPlan = sellLimit
    verdict = "SELL_LIMIT"
  }

  const isBuy = verdict === "BUY_LIMIT"
  const totalScore = evaluateCompositeScore(chosenPlan)

  const primaryReason = isBuy
    ? `Thiết lập Buy Limit tại vùng ${chosenPlan.entry.toFixed(2)} đạt điểm chất lượng ${chosenPlan.zoneQualityScore.toFixed(0)}/100 cùng chiều chế độ thị trường.`
    : `Thiết lập Sell Limit tại vùng ${chosenPlan.entry.toFixed(2)} đạt điểm chất lượng ${chosenPlan.zoneQualityScore.toFixed(0)}/100 cùng chiều chế độ thị trường.`

  const invalidationCondition = isBuy
    ? `Kế hoạch bị HỦY nếu giá đóng cửa M15 xuyên thủng mốc SL ${chosenPlan.stopLoss.toFixed(2)} hoặc giá hiện tại phá đỉnh mục tiêu ${chosenPlan.target.toFixed(2)} trước khi khớp entry.`
    : `Kế hoạch bị HỦY nếu giá đóng cửa M15 vượt qua mốc SL ${chosenPlan.stopLoss.toFixed(2)} hoặc giá hiện tại phá đáy mục tiêu ${chosenPlan.target.toFixed(2)} trước khi khớp entry.`

  const secondaryReasons = [
    ...chosenPlan.evidence,
    `Tỷ lệ R:R = ${chosenPlan.rewardRisk.toFixed(2)}R (Entry: ${chosenPlan.entry.toFixed(2)}, SL: ${chosenPlan.stopLoss.toFixed(2)}, TP: ${chosenPlan.target.toFixed(2)}).`,
    `Khoảng cách từ giá hiện tại (${currentPrice.toFixed(2)}): ${chosenPlan.distanceAtr.toFixed(2)} ATR.`,
  ]

  if (!marketOpen) {
    secondaryReasons.push(
      "Lưu ý: Thị trường đóng cửa — Đặt lệnh chờ sẵn trước phiên mở cửa."
    )
  }

  return {
    verdict,
    recommendedPlan: chosenPlan,
    primaryReason,
    secondaryReasons,
    invalidationCondition,
    scoreSummary: {
      zoneQualityScore: chosenPlan.zoneQualityScore,
      fillScore: chosenPlan.fillScore,
      adverseSelectionScore: chosenPlan.adverseSelectionScore,
      totalScore: Number(totalScore.toFixed(1)),
    },
    expiresAt: calculateExpiryTime(analysis.latestBarTime, 0),
  }
}
