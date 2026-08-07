"use client"

import { useState } from "react"

import {
  Activity,
  AlertTriangle,
  Clock3,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDataHealth } from "@/hooks/use-data-health"
import { useLocale } from "@/components/providers/locale-provider"
import { cn } from "@/lib/utils"

function formatTime(isoString: string | null, locale: string = "vi-VN"): string {
  if (!isoString) return "—"

  return new Intl.DateTimeFormat(locale === "zh-CN" ? "zh-CN" : "vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoString))
}

function HealthBadge({
  status,
}: {
  status: "good" | "warning" | "error" | "closed"
}) {
  const { t } = useLocale()
  if (status === "good") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-teal-300">
        <ShieldCheck className="h-3.5 w-3.5" />
        {t("kpi.dataHealth.pass")}
      </span>
    )
  }

  if (status === "warning") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5" />
        {t("kpi.dataHealth.warning")}
      </span>
    )
  }

  if (status === "error") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        Lỗi
      </span>
    )
  }

  return (
    <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
      <Clock3 className="h-3.5 w-3.5" />
      Ngoài phiên
    </span>
  )
}

function DataRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="font-mono text-xs text-slate-300">{value}</span>
    </div>
  )
}

export function DataHealthPanel() {
  const { t, locale } = useLocale()
  const healthQuery = useDataHealth()
  const [showDetails, setShowDetails] = useState(false)

  if (healthQuery.isPending) {
    return (
      <Card className="border-white/[0.07] bg-[#0a1019]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">
            {t("health.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16 rounded-xl" />
        </CardContent>
      </Card>
    )
  }

  const data = healthQuery.data
  const error = healthQuery.error
  const isPending = healthQuery.isPending
  const isFetching = healthQuery.isFetching
  const refetch = healthQuery.refetch

  return (
    <Card
      id="suc-khoe"
      className="scroll-mt-28 border-white/[0.07] bg-[#0a1019]"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-violet-300" />
            <CardTitle className="text-sm font-medium">
              {t("health.title")}
            </CardTitle>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-slate-400"
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? "Thu gọn" : "Chi tiết"}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg border border-white/[0.07]"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Làm mới sức khỏe dữ liệu"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {isPending ? (
          <Skeleton className="h-10 rounded-xl" />
        ) : error || !data ? (
          <div className="flex gap-2 rounded-xl border border-rose-400/10 bg-rose-400/[0.04] p-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <p className="text-xs leading-5 text-slate-300">
              {error instanceof Error
                ? error.message
                : "Không đọc được sức khỏe dữ liệu."}
            </p>
          </div>
        ) : (
          <>
            {/* Khối Banner độ tin cậy thu gọn mặc định */}
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <HealthBadge status={data.healthStatus} />
                <span className="text-slate-600">·</span>
                <span className="text-xs text-slate-400">
                  {data.usableBarCount} nến mượt
                </span>
              </div>

              <span className="font-mono text-xs text-slate-400">
                {data.marketOpen ? "Đang mở" : "Đóng cửa"}
              </span>
            </div>

            {/* Chi tiết khi mở rộng */}
            {showDetails && (
              <div className="space-y-3 pt-2">
                <div className="divide-y divide-white/[0.04]">
                  <DataRow label="Nguồn" value="Twelve Data" />
                  <DataRow label="Chế độ giá" value="Composite Mid" />
                  <DataRow label="Venue" value="Không phải XM" />
                  <DataRow
                    label="Nến tradable gần nhất"
                    value={formatTime(data.latestTradableBarTime)}
                  />
                  {data.marketOpen && data.lagMinutes !== null && (
                    <DataRow
                      label="Độ trễ kể từ nến đóng"
                      value={`${data.lagMinutes} phút`}
                    />
                  )}
                  <DataRow
                    label="Tổng nến sử dụng được"
                    value={data.usableBarCount.toLocaleString("vi-VN")}
                  />
                  <DataRow
                    label="Collector gần nhất"
                    value={
                      data.latestCollectorRun
                        ? `${data.latestCollectorRun.status} · ${formatTime(data.latestCollectorRun.startedAt)}`
                        : "—"
                    }
                  />
                </div>

                {data.issues.length > 0 && (
                  <div className="space-y-1.5">
                    {data.issues.map((issue, index) => (
                      <div
                        key={index}
                        className="flex gap-2 rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-2.5"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                        <p className="text-xs leading-5 text-slate-300">
                          {issue}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 rounded-xl border border-violet-400/10 bg-violet-400/[0.04] p-2.5">
                  <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                  <p className="text-xs leading-5 text-slate-400">
                    Twelve Data là giá tổng hợp (composite mid), không phải
                    bid/ask thực tế của XM.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
