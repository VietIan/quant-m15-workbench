"use client"

import {
  AlertTriangle,
  CheckCircle2,
  LockKeyhole,
  ShieldAlert,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  type QuantLimitPlan,
  useQuantAnalysis,
} from "@/hooks/use-quant-analysis"
import { cn } from "@/lib/utils"

function formatPrice(value: number) {
  return value.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function stateLabel(
  state: QuantLimitPlan["state"]
) {
  switch (state) {
    case "armed":
      return "Sẵn sàng"

    case "invalid":
      return "Không hợp lệ"

    default:
      return "Quan sát"
  }
}

function stateClass(
  state: QuantLimitPlan["state"]
) {
  switch (state) {
    case "armed":
      return "border-teal-400/20 bg-teal-400/10 text-teal-300"

    case "invalid":
      return "border-rose-400/20 bg-rose-400/10 text-rose-300"

    default:
      return "border-violet-400/20 bg-violet-400/10 text-violet-200"
  }
}

type ScoreRowProps = {
  label: string
  score: number
  danger?: boolean
}

function ScoreRow({
  label,
  score,
  danger = false,
}: ScoreRowProps) {
  const color = danger
    ? score >= 65
      ? "bg-rose-400"
      : score >= 40
        ? "bg-amber-300"
        : "bg-teal-400"
    : score >= 70
      ? "bg-teal-400"
      : score >= 45
        ? "bg-amber-300"
        : "bg-rose-400"

  return (
    <div className="space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-400">
          {label}
        </span>

        <span className="font-mono text-xs font-semibold text-slate-200">
          {score.toFixed(1)}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={cn(
            "h-full rounded-full transition-[width]",
            color
          )}
          style={{
            width: `${Math.max(0, Math.min(100, score))}%`,
          }}
        />
      </div>
    </div>
  )
}

function PlanDetails({
  plan,
}: {
  plan: QuantLimitPlan
}) {
  const isBuy = plan.side === "buy-limit"

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Badge
          className={cn(
            "border",
            stateClass(plan.state)
          )}
        >
          {stateLabel(plan.state)}
        </Badge>

        <span
          className={cn(
            "text-xs font-medium",
            isBuy
              ? "text-teal-300"
              : "text-rose-300"
          )}
        >
          {isBuy ? "Mua giới hạn" : "Bán giới hạn"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">
            Điểm vào
          </p>

          <p className="mt-2 font-mono text-sm font-semibold">
            {formatPrice(plan.entry)}
          </p>
        </div>

        <div className="rounded-xl border border-rose-400/10 bg-rose-400/[0.04] p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">
            Cắt lỗ
          </p>

          <p className="mt-2 font-mono text-sm font-semibold text-rose-300">
            {formatPrice(plan.stopLoss)}
          </p>
        </div>

        <div className="rounded-xl border border-teal-400/10 bg-teal-400/[0.04] p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">
            Mục tiêu
          </p>

          <p className="mt-2 font-mono text-sm font-semibold text-teal-300">
            {formatPrice(plan.target)}
          </p>
        </div>
      </div>

      <div className="grid gap-2">
        <ScoreRow
          label="Chất lượng vùng"
          score={plan.zoneQualityScore}
        />

        <ScoreRow
          label="Khả năng tiếp cận và khớp"
          score={plan.fillScore}
        />

        <ScoreRow
          label="Rủi ro bị chọn ngược"
          score={plan.adverseSelectionScore}
          danger
        />
      </div>

      <div className="flex min-h-11 items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3">
        <span className="text-xs text-slate-400">
          Tỷ lệ lợi nhuận/rủi ro
        </span>

        <span className="font-mono text-xs font-semibold">
          {plan.rewardRisk.toFixed(2)}R
        </span>
      </div>

      <div className="flex min-h-11 items-center justify-between rounded-xl border border-violet-400/10 bg-violet-400/[0.04] px-3">
        <div className="flex items-center gap-2">
          <LockKeyhole className="h-3.5 w-3.5 text-violet-300" />

          <span className="text-xs text-slate-400">
            Kỳ vọng sau chi phí
          </span>
        </div>

        <span className="text-xs font-medium text-violet-200">
          Đang khóa
        </span>
      </div>

      {plan.evidence.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Bằng chứng ủng hộ
          </p>

          {plan.evidence.map((item) => (
            <div
              key={item}
              className="flex gap-2 rounded-xl border border-teal-400/10 bg-teal-400/[0.04] p-3"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />

              <p className="text-xs leading-5 text-slate-300">
                {item}
              </p>
            </div>
          ))}
        </div>
      )}

      {plan.risks.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Bằng chứng phản đối
          </p>

          {plan.risks.map((item) => (
            <div
              key={item}
              className="flex gap-2 rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-3"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />

              <p className="text-xs leading-5 text-slate-300">
                {item}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function LimitPlanPanel() {
  const { data, error, isPending } =
    useQuantAnalysis()

  if (isPending) {
    return (
      <Card className="border-white/[0.07] bg-[#0a1019]">
        <CardContent className="space-y-3 p-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (error || !data) {
    return (
      <Card className="border-rose-400/20 bg-[#0a1019]">
        <CardContent className="flex gap-3 p-4">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />

          <p className="text-xs leading-5 text-slate-300">
            {error instanceof Error
              ? error.message
              : "Không đọc được lõi Quant."}
          </p>
        </CardContent>
      </Card>
    )
  }

  const regimeLabel =
    data.analysis.regime.type === "uptrend"
      ? "Xu hướng tăng"
      : data.analysis.regime.type === "downtrend"
        ? "Xu hướng giảm"
        : "Đi ngang"

  const defaultTab = data.decision.verdict === "SELL_LIMIT" ? "sell" : "buy"

  return (
    <Card className="border-white/[0.07] bg-[#0a1019]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-medium">
              Chi tiết kế hoạch lệnh chờ
            </CardTitle>

            <p className="mt-1 text-xs text-slate-500">
              {regimeLabel} · sức mạnh{" "}
              {data.analysis.regime.strengthScore.toFixed(0)}
            </p>
          </div>

          <Badge className="border border-violet-400/20 bg-violet-400/10 text-violet-200">
            Quant v0.1
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue={defaultTab}>
          <TabsList className="grid h-11 w-full grid-cols-2 bg-white/[0.04]">
            <TabsTrigger value="buy" className="flex items-center gap-1.5">
              <span>Mua giới hạn</span>
              {data.decision.verdict === "BUY_LIMIT" && (
                <span className="rounded bg-teal-400/20 px-1 py-0.5 text-[9px] font-bold text-teal-300">
                  Đề xuất
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger value="sell" className="flex items-center gap-1.5">
              <span>Bán giới hạn</span>
              {data.decision.verdict === "SELL_LIMIT" && (
                <span className="rounded bg-rose-400/20 px-1 py-0.5 text-[9px] font-bold text-rose-300">
                  Đề xuất
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="buy">
            <PlanDetails
              plan={
                data.analysis.plans.buyLimit
              }
            />
          </TabsContent>

          <TabsContent value="sell">
            <PlanDetails
              plan={
                data.analysis.plans.sellLimit
              }
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}