import type { QuantDecision } from "@/lib/quant/decision"
import type { Locale } from "./types"

export function getLocalizedDecision(
  decision: QuantDecision,
  locale: Locale
): QuantDecision {
  if (locale !== "zh-CN") return decision

  const { verdict, recommendedPlan, scoreSummary } = decision
  const isBuy = verdict === "BUY_LIMIT"

  let primaryReason = decision.primaryReason
  let invalidationCondition = decision.invalidationCondition
  let secondaryReasons = [...decision.secondaryReasons]

  if (verdict === "NO_TRADE") {
    primaryReason = "市场休市中 — 保持观望状态。"
    invalidationCondition = "耐心等待K线收盘形成新枢轴或清晰盘整区。"
    secondaryReasons = secondaryReasons.map((r) => {
      if (r.includes("Thị trường hiện ngoài phiên")) {
        return "市场目前处于非交易时段。"
      }
      if (r.includes("Chất lượng vùng giá chưa đạt")) {
        return "价格区间质量未达最低阈值 (60/100)。"
      }
      if (r.includes("Rủi ro bị chọn ngược")) {
        return "逆向选择风险过高 (> 55/100)。"
      }
      if (r.includes("Yêu cầu tối thiểu")) {
        return "最低要求：区间分 ≥ 60，成交分 ≥ 40，逆向风险 ≤ 55，盈亏比 ≥ 1.5R。"
      }
      if (r.includes("Chưa xuất hiện thiết lập")) {
        return "尚未出现足够证据支持的价格区间设置。"
      }
      return r
    })
  } else if (recommendedPlan) {
    const entryStr = recommendedPlan.entry.toFixed(2)
    const slStr = recommendedPlan.stopLoss.toFixed(2)
    const tpStr = recommendedPlan.target.toFixed(2)
    const scoreStr = recommendedPlan.zoneQualityScore.toFixed(0)

    if (isBuy) {
      primaryReason = `在 ${entryStr} 区域的 Buy Limit 设置达到质量评分 ${scoreStr}/100，与市场趋势一致。`
      invalidationCondition = `如果 M15 K线收盘跌破止损位 ${slStr} 或现价在触及入场前突破目标位 ${tpStr}，则计划取消。`
    } else {
      primaryReason = `在 ${entryStr} 区域的 Sell Limit 设置达到质量评分 ${scoreStr}/100，与市场趋势一致。`
      invalidationCondition = `如果 M15 K线收盘突破止损位 ${slStr} 或现价在触及入场前跌破目标位 ${tpStr}，则计划取消。`
    }

    secondaryReasons = secondaryReasons.map((r) => {
      if (r.includes("Tỷ lệ R:R")) {
        return `盈亏比 = ${recommendedPlan.rewardRisk.toFixed(2)}R (入场: ${entryStr}, 止损: ${slStr}, 止盈: ${tpStr})。`
      }
      if (r.includes("Khoảng cách từ giá hiện tại")) {
        return `距离当前价格: ${recommendedPlan.distanceAtr.toFixed(2)} ATR。`
      }
      if (r.includes("Thị trường đóng cửa")) {
        return "提示：市场休市 — 开盘前提前挂单。"
      }
      if (r.includes("Vùng Demand M15 hợp lưu")) {
        return "M15 需求区汇合 EMA50 支撑。"
      }
      if (r.includes("Vùng Supply M15 hợp lưu")) {
        return "M15 供应区汇合 EMA50 阻力。"
      }
      return r
    })
  }

  return {
    ...decision,
    primaryReason,
    invalidationCondition,
    secondaryReasons,
  }
}
