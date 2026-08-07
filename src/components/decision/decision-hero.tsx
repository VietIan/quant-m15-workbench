"use client"

import {
  AlertOctagon,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Eye,
  ShieldAlert,
  Sparkles,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { QuantDecision } from "@/lib/quant/decision"
import { useLocale } from "@/components/providers/locale-provider"
import { getLocalizedDecision } from "@/lib/i18n/decision-translator"
import { cn } from "@/lib/utils"

function formatPrice(val: number): string {
  return val.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatTime(isoStr: string | null, locale: string): string {
  if (!isoStr) return "—"
  return new Intl.DateTimeFormat(locale === "zh-CN" ? "zh-CN" : "vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    hour12: false,
  }).format(new Date(isoStr))
}

export function DecisionHero({
  decision: rawDecision,
}: {
  decision: QuantDecision
}) {
  const { t, locale } = useLocale()
  const decision = getLocalizedDecision(rawDecision, locale)
  const { verdict, recommendedPlan, primaryReason, invalidationCondition, scoreSummary, expiresAt } = decision

  if (verdict === "NO_TRADE" || !recommendedPlan) {
    return (
      <Card
        id="ket-luan-hero"
        className="scroll-mt-28 border-violet-500/20 bg-gradient-to-br from-[#0e0c1a] via-[#090c15] to-[#070a10]"
      >
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
                <Eye className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {t("decision.directive")}
                </p>
                <h2 className="text-lg font-bold text-violet-200 sm:text-xl">
                  {t("decision.noTradeTitle")}
                </h2>
              </div>
            </div>

            <Badge className="border border-violet-400/20 bg-violet-400/10 text-violet-300">
              {t("decision.noTradeBadge")}
            </Badge>
          </div>

          <div className="rounded-xl border border-violet-400/10 bg-violet-500/[0.04] p-3.5">
            <p className="text-xs leading-relaxed text-slate-200">
              {primaryReason}
            </p>
          </div>

          {invalidationCondition && (
            <div className="flex gap-2 rounded-xl border border-slate-700/40 bg-slate-800/20 p-3 text-xs text-slate-400">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <p className="leading-snug">{invalidationCondition}</p>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  const isBuy = verdict === "BUY_LIMIT"

  return (
    <Card
      id="ket-luan-hero"
      className={cn(
        "scroll-mt-28 border-2 transition-all",
        isBuy
          ? "border-teal-400/30 bg-gradient-to-br from-[#061814] via-[#071116] to-[#05080d]"
          : "border-rose-400/30 bg-gradient-to-br from-[#1a080c] via-[#12080f] to-[#05080d]"
      )}
    >
      <CardContent className="space-y-4 p-4 sm:p-6">
        {/* Header Badge & Title */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border",
                isBuy
                  ? "border-teal-400/30 bg-teal-400/10 text-teal-300"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-300"
              )}
            >
              {isBuy ? (
                <ArrowUpRight className="h-5 w-5" />
              ) : (
                <ArrowDownLeft className="h-5 w-5" />
              )}
            </span>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  {t("decision.mainTitle")}
                </span>
                {scoreSummary && (
                  <Badge
                    className={cn(
                      "border text-[10px]",
                      isBuy
                        ? "border-teal-400/20 bg-teal-400/10 text-teal-300"
                        : "border-rose-400/20 bg-rose-400/10 text-rose-300"
                    )}
                  >
                    {t("decision.totalScore")} {scoreSummary.totalScore.toFixed(0)}/100
                  </Badge>
                )}
              </div>

              <h2
                className={cn(
                  "text-xl font-bold tracking-tight sm:text-2xl",
                  isBuy ? "text-teal-300" : "text-rose-300"
                )}
              >
                {isBuy ? t("decision.buyLimit") : t("decision.sellLimit")}
              </h2>
            </div>
          </div>

          {expiresAt && (
            <div className="hidden text-right sm:block">
              <span className="flex items-center gap-1 text-[10px] text-slate-400">
                <Clock className="h-3 w-3" /> {t("decision.expiresAt")}
              </span>
              <span className="font-mono text-xs text-slate-300">
                {formatTime(expiresAt, locale)}
              </span>
            </div>
          )}
        </div>

        {/* Primary reason banner */}
        <div
          className={cn(
            "rounded-xl border p-3.5 text-xs leading-relaxed",
            isBuy
              ? "border-teal-400/15 bg-teal-400/[0.04] text-teal-100"
              : "border-rose-400/15 bg-rose-400/[0.04] text-rose-100"
          )}
        >
          <div className="flex items-start gap-2">
            <Sparkles
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                isBuy ? "text-teal-300" : "text-rose-300"
              )}
            />
            <p>{primaryReason}</p>
          </div>
        </div>

        {/* Price Grid (Entry, SL, TP, R:R) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
            <p className="text-[10px] uppercase text-slate-400">{t("decision.entryZone")}</p>
            <p className="mt-1 font-mono text-base font-bold text-slate-100 sm:text-lg">
              {formatPrice(recommendedPlan.entry)}
            </p>
          </div>

          <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-3">
            <p className="text-[10px] uppercase text-slate-400">{t("decision.stopLoss")}</p>
            <p className="mt-1 font-mono text-base font-bold text-rose-300 sm:text-lg">
              {formatPrice(recommendedPlan.stopLoss)}
            </p>
          </div>

          <div className="rounded-xl border border-teal-400/20 bg-teal-400/[0.04] p-3">
            <p className="text-[10px] uppercase text-slate-400">{t("decision.takeProfit")}</p>
            <p className="mt-1 font-mono text-base font-bold text-teal-300 sm:text-lg">
              {formatPrice(recommendedPlan.target)}
            </p>
          </div>

          <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.04] p-3">
            <p className="text-[10px] uppercase text-slate-400">{t("decision.rewardRisk")}</p>
            <p className="mt-1 font-mono text-base font-bold text-violet-200 sm:text-lg">
              {recommendedPlan.rewardRisk.toFixed(2)}R
            </p>
          </div>
        </div>

        {/* Invalidation Rules */}
        {invalidationCondition && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-xs text-amber-200">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="space-y-0.5">
              <span className="font-semibold uppercase tracking-wider text-amber-300">
                {t("decision.cancelCondition")}
              </span>
              <p className="leading-relaxed text-amber-100/90">
                {invalidationCondition}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
