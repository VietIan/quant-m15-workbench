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
import { useLocale } from "@/components/providers/locale-provider"
import { cn } from "@/lib/utils"

function formatPrice(value: number) {
  return value.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function stateLabel(
  state: QuantLimitPlan["state"],
  t: (key: any) => string
) {
  switch (state) {
    case "armed":
      return t("plan.stateArmed")

    case "invalid":
      return t("plan.stateInvalid")

    default:
      return t("plan.stateObserve")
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
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  )
}

function PlanCard({
  plan,
  currentPrice,
}: {
  plan: QuantLimitPlan
  currentPrice: number
}) {
  const { t } = useLocale()
  const isBuy = plan.side === "buy-limit"

  return (
    <div className="space-y-4">
      {/* Header Badge */}
      <div className="flex items-center justify-between gap-3">
        <Badge
          className={cn("border font-semibold", stateClass(plan.state))}
        >
          {stateLabel(plan.state, t)}
        </Badge>

        <span className="font-mono text-xs text-slate-400">
          {t("plan.distanceAtr")}: {plan.distanceAtr.toFixed(2)} ATR
        </span>
      </div>

      {/* Entry, SL, TP Grid */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase text-slate-400">{t("decision.entryZone")}</p>
          <p className="mt-1 font-mono text-sm font-bold text-slate-100 sm:text-base">
            {formatPrice(plan.entry)}
          </p>
        </div>

        <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-3">
          <p className="text-[10px] uppercase text-slate-400">{t("decision.stopLoss")}</p>
          <p className="mt-1 font-mono text-sm font-bold text-rose-300 sm:text-base">
            {formatPrice(plan.stopLoss)}
          </p>
        </div>

        <div className="rounded-xl border border-teal-400/20 bg-teal-400/[0.04] p-3">
          <p className="text-[10px] uppercase text-slate-400">{t("decision.takeProfit")}</p>
          <p className="mt-1 font-mono text-sm font-bold text-teal-300 sm:text-base">
            {formatPrice(plan.target)}
          </p>
        </div>
      </div>

      {/* Scores */}
      <div className="space-y-2">
        <ScoreRow label={t("decision.scoreZone")} score={plan.zoneQualityScore} />
        <ScoreRow label={t("decision.scoreFill")} score={plan.fillScore} />
        <ScoreRow label={t("decision.scoreAdverse")} score={plan.adverseSelectionScore} danger />
      </div>

      {/* Invalid reasons */}
      {plan.invalidReasons.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
            Lý do không đạt tiêu chuẩn
          </p>
          <div className="space-y-1.5">
            {plan.invalidReasons.map((reason, idx) => (
              <div
                key={idx}
                className="flex gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-2.5 text-xs text-rose-200"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <p className="leading-snug">{reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evidence */}
      {plan.evidence.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">
            {t("decision.evidenceTitle")}
          </p>
          <div className="space-y-1.5">
            {plan.evidence.map((item, idx) => (
              <div
                key={idx}
                className="flex gap-2 rounded-xl border border-teal-400/15 bg-teal-400/[0.04] p-2.5 text-xs text-teal-100"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <p className="leading-snug">{item}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risks */}
      {plan.risks.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            {t("decision.risksTitle")}
          </p>
          <div className="space-y-1.5">
            {plan.risks.map((risk, idx) => (
              <div
                key={idx}
                className="flex gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-2.5 text-xs text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <p className="leading-snug">{risk}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function LimitPlanPanel() {
  const { t } = useLocale()
  const quantQuery = useQuantAnalysis()

  const analysis = quantQuery.data?.analysis

  return (
    <Card className="border-white/[0.07] bg-[#0a1019]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">
          {t("plan.title")}
        </CardTitle>
      </CardHeader>

      <CardContent>
        {quantQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-10 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : analysis ? (
          <Tabs defaultValue="buy" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-xl bg-white/[0.04] p-1">
              <TabsTrigger value="buy" className="rounded-lg text-xs font-semibold">
                {t("plan.buyTab")}
              </TabsTrigger>
              <TabsTrigger value="sell" className="rounded-lg text-xs font-semibold">
                {t("plan.sellTab")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="buy" className="mt-4">
              <PlanCard plan={analysis.plans.buyLimit} currentPrice={analysis.currentPrice} />
            </TabsContent>

            <TabsContent value="sell" className="mt-4">
              <PlanCard plan={analysis.plans.sellLimit} currentPrice={analysis.currentPrice} />
            </TabsContent>
          </Tabs>
        ) : (
          <p className="text-xs text-slate-500">Chưa có dữ liệu kế hoạch.</p>
        )}
      </CardContent>
    </Card>
  )
}