"use client"

import {
  AlertTriangle,
  CheckCircle2,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { QuantDecision } from "@/lib/quant/decision"
import { useLocale } from "@/components/providers/locale-provider"
import { getLocalizedDecision } from "@/lib/i18n/decision-translator"
import { cn } from "@/lib/utils"

function ScoreBar({
  label,
  score,
  inverted = false,
}: {
  label: string
  score: number
  inverted?: boolean
}) {
  const isDanger = inverted ? score >= 60 : score < 45
  const isWarning = inverted
    ? score >= 40 && score < 60
    : score >= 45 && score < 70

  const color = isDanger
    ? "bg-rose-400"
    : isWarning
      ? "bg-amber-300"
      : "bg-teal-400"

  return (
    <div className="space-y-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono font-semibold text-slate-200">
          {score.toFixed(1)}/100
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

export function DecisionReasons({
  decision: rawDecision,
}: {
  decision: QuantDecision
}) {
  const { t, locale } = useLocale()
  const decision = getLocalizedDecision(rawDecision, locale)
  const { secondaryReasons, scoreSummary, recommendedPlan } = decision

  return (
    <Card className="border-white/[0.07] bg-[#0a1019]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">
          {t("decision.reasonsTitle")}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Score breakdown if available */}
        {scoreSummary && (
          <div className="grid gap-2 sm:grid-cols-3">
            <ScoreBar
              label={t("decision.scoreZone")}
              score={scoreSummary.zoneQualityScore}
            />

            <ScoreBar
              label={t("decision.scoreFill")}
              score={scoreSummary.fillScore}
            />

            <ScoreBar
              label={t("decision.scoreAdverse")}
              score={scoreSummary.adverseSelectionScore}
              inverted
            />
          </div>
        )}

        {/* Secondary reasons list */}
        {secondaryReasons.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {t("decision.evidenceTitle")}
            </p>

            <div className="space-y-1.5">
              {secondaryReasons.map((reason, idx) => (
                <div
                  key={idx}
                  className="flex gap-2.5 rounded-xl border border-teal-400/10 bg-teal-400/[0.03] p-3 text-xs leading-relaxed text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  <p>{reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evidence & Risks from recommended plan */}
        {recommendedPlan && recommendedPlan.risks.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {t("decision.risksTitle")}
            </p>

            <div className="space-y-1.5">
              {recommendedPlan.risks.map((risk, idx) => (
                <div
                  key={idx}
                  className="flex gap-2.5 rounded-xl border border-amber-400/10 bg-amber-400/[0.03] p-3 text-xs leading-relaxed text-slate-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <p>{risk}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
