"use client"

import { useState } from "react"
import {
  AlertTriangle,
  Download,
  FlaskConical,
  Info,
  LockKeyhole,
  RefreshCw,
} from "lucide-react"
import { toast } from "sonner"

import { useLocale } from "@/components/providers/locale-provider"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { BacktestResult } from "@/lib/quant/backtest"

type BacktestResponse =
  | { success: true; cached: boolean; data: BacktestResult }
  | { success: false; message: string }

function MetricRow({
  label,
  value,
  tone,
}: {
  label: string
  value: string | null
  tone?: "positive" | "negative" | "warning" | "neutral"
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs text-slate-500">{label}</span>
      <span
        className={cn(
          "font-mono text-xs font-medium",
          tone === "positive" && "text-teal-300",
          tone === "negative" && "text-rose-300",
          tone === "warning" && "text-amber-300",
          (!tone || tone === "neutral") && "text-slate-200"
        )}
      >
        {value ?? "—"}
      </span>
    </div>
  )
}

function GroupMetrics({
  title,
  metrics,
}: {
  title: string
  metrics: BacktestResult["total"] | null
}) {
  if (!metrics) return null

  const winRatePct = metrics.winRate !== null
    ? `${(metrics.winRate * 100).toFixed(1)}%`
    : null

  const fillRatePct = metrics.fillRate !== null
    ? `${(metrics.fillRate * 100).toFixed(1)}%`
    : null

  return (
    <div className="space-y-1">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3">
        <MetricRow
          label="Tổng tín hiệu"
          value={metrics.candidateCount.toString()}
        />
        <MetricRow
          label="Đã fill"
          value={`${metrics.filledCount} (${fillRatePct ?? "—"})`}
        />
        <MetricRow
          label="Không fill"
          value={metrics.unfilledCount.toString()}
        />
        <MetricRow
          label="Thắng / Thua"
          value={`${metrics.winCount} / ${metrics.lossCount}`}
        />
        <MetricRow
          label="Win rate"
          value={winRatePct}
          tone={
            metrics.winRate !== null
              ? metrics.winRate >= 0.5
                ? "positive"
                : "negative"
              : "neutral"
          }
        />
        <MetricRow
          label="Expectancy gross R"
          value={
            metrics.grossExpectancyR !== null
              ? `${metrics.grossExpectancyR.toFixed(3)}R`
              : null
          }
          tone={
            metrics.grossExpectancyR !== null
              ? metrics.grossExpectancyR > 0
                ? "positive"
                : "negative"
              : "neutral"
          }
        />
        <MetricRow
          label="Expectancy net R (−0.08R)"
          value={
            metrics.netExpectancyR !== null
              ? `${metrics.netExpectancyR.toFixed(3)}R`
              : null
          }
          tone={
            metrics.netExpectancyR !== null
              ? metrics.netExpectancyR > 0
                ? "positive"
                : "negative"
              : "neutral"
          }
        />
        <MetricRow
          label="Total R"
          value={`${metrics.totalNetR.toFixed(2)}R`}
          tone={metrics.totalNetR > 0 ? "positive" : "negative"}
        />
        <MetricRow
          label="Profit factor"
          value={
            metrics.profitFactor !== null
              ? metrics.profitFactor.toFixed(2)
              : null
          }
          tone={
            metrics.profitFactor !== null
              ? metrics.profitFactor > 1
                ? "positive"
                : "negative"
              : "neutral"
          }
        />
        <MetricRow
          label="Max drawdown R"
          value={`${metrics.maxDrawdownR.toFixed(2)}R`}
          tone="negative"
        />
        <MetricRow
          label="Streak W/L"
          value={`${metrics.longestWinStreak}/${metrics.longestLossStreak}`}
        />
        <MetricRow
          label="Ambiguous (OHLC)"
          value={`${metrics.ambiguousCount}`}
          tone="warning"
        />
      </div>
    </div>
  )
}

export function BacktestPanel() {
  const { t } = useLocale()
  const [result, setResult] = useState<BacktestResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cached, setCached] = useState(false)

  async function runBacktest() {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/backtest/xauusd", {
        cache: "no-store",
      })
      const payload = (await response.json()) as BacktestResponse

      if (!payload.success) {
        throw new Error(payload.message)
      }

      setResult(payload.data)
      setCached(payload.cached)

      if (payload.data.insufficientDataReason) {
        toast.warning(payload.data.insufficientDataReason)
      } else {
        toast.success("Hoàn thành kiểm định mô phỏng.")
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi chạy backtest."
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  async function downloadCsv() {
    try {
      const response = await fetch(
        "/api/backtest/xauusd?format=csv"
      )

      if (!response.ok) {
        throw new Error("Không tải được CSV.")
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "backtest-xauusd-m15.csv"
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi tải CSV."
      )
    }
  }

  return (
    <Card
      id="kiem-dinh"
      className="scroll-mt-28 border-white/[0.07] bg-[#0a1019]"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-violet-300" />
            <CardTitle className="text-sm font-medium">
              {t("backtest.title")}
            </CardTitle>
          </div>

          {cached && (
            <Badge className="border border-slate-500/20 bg-slate-500/10 text-xs text-slate-400">
              Cached
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Disclaimer quan trọng */}
        <div className="flex gap-2 rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-3">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <p className="text-xs leading-5 text-slate-300">
            Kiểm định trên dữ liệu tham chiếu Twelve Data composite-mid.
            Không phản ánh kết quả thực tế tại XM. Intrabar OHLC
            không xác định thứ tự tick — xử lý bảo thủ (SL trước).
          </p>
        </div>

        {/* Khóa win rate/expectancy nếu chưa đủ mẫu */}
        <div className="flex items-center gap-2 rounded-xl border border-violet-400/10 bg-violet-400/[0.04] px-3 py-2.5">
          <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-violet-300" />
          <p className="text-xs text-slate-400">
            Win rate và expectancy chỉ có nghĩa sau ≥100 lệnh fill và
            calibration đầy đủ.
          </p>
        </div>

        {/* Nút chạy */}
        <div className="flex gap-2">
          <Button
            className="h-11 flex-1"
            onClick={() => void runBacktest()}
            disabled={loading}
          >
            {loading ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Đang chạy...
              </>
            ) : (
              <>
                <FlaskConical className="mr-2 h-4 w-4" />
                Chạy kiểm định
              </>
            )}
          </Button>

          {result && (
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0 border-white/[0.1]"
              onClick={() => void downloadCsv()}
              aria-label="Tải CSV"
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>

        {error && (
          <p className="text-xs text-rose-300">{error}</p>
        )}

        {/* Kết quả */}
        {result && (
          <div className="space-y-4">
            {/* Thông tin mẫu */}
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
              <div>
                <span className="text-slate-500">Từ: </span>
                {result.sampleStartTime
                  ? new Date(result.sampleStartTime).toLocaleDateString(
                      "vi-VN"
                    )
                  : "—"}
              </div>
              <div>
                <span className="text-slate-500">Đến: </span>
                {result.sampleEndTime
                  ? new Date(result.sampleEndTime).toLocaleDateString(
                      "vi-VN"
                    )
                  : "—"}
              </div>
              <div>
                <span className="text-slate-500">Nến: </span>
                {result.barsUsed.toLocaleString("vi-VN")}
              </div>
              <div>
                <span className="text-slate-500">Tín hiệu: </span>
                {result.candiadatesTotal.toLocaleString("vi-VN")}
              </div>
            </div>

            {result.insufficientDataReason ? (
              <div className="flex gap-2 rounded-xl border border-slate-400/10 bg-slate-400/[0.04] p-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <p className="text-xs text-slate-400">
                  {result.insufficientDataReason}
                </p>
              </div>
            ) : (
              <>
                <GroupMetrics title="Tổng hợp" metrics={result.total} />
                <GroupMetrics
                  title="Buy Limit"
                  metrics={result.buyLimit}
                />
                <GroupMetrics
                  title="Sell Limit"
                  metrics={result.sellLimit}
                />
              </>
            )}

            {/* Disclaimer chi phí */}
            <p className="text-[10px] leading-4 text-slate-600">
              Chi phí: {result.researchCostR}R/lệnh (giả định nghiên
              cứu). {result.disclaimer}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
