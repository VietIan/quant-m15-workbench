"use client"

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  RefreshCw,
  ShieldAlert,
  Target,
  Wifi,
  WifiOff,
} from "lucide-react"
import { LimitPlanPanel } from "@/components/plans/limit-plan-panel"
import { XauUsdChart } from "@/components/market/xauusd-chart"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useXauUsdMarket } from "@/hooks/use-xauusd-market"
import { cn } from "@/lib/utils"

const lifecycleSteps = [
  "Quan sát",
  "Sẵn sàng",
  "Lệnh chờ",
  "Đã khớp",
  "Đã đóng",
]

function formatPrice(price?: number): string {
  if (price === undefined) {
    return "—"
  }

  return price.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatUpdateTime(time: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(time))
}

function WorkbenchLoading() {
  return (
    <main className="min-h-dvh bg-[#05080d] p-3 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-4">
        <Skeleton className="h-16 w-full rounded-2xl" />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[460px] rounded-2xl" />
          <Skeleton className="h-[460px] rounded-2xl" />
        </div>
      </div>
    </main>
  )
}

export function QuantWorkbench() {
  const {
    data,
    error,
    isPending,
    isFetching,
    refetch,
  } = useXauUsdMarket()

  if (isPending) {
    return <WorkbenchLoading />
  }

  if (error || !data) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#05080d] p-4">
        <Card className="w-full max-w-md border-rose-500/20 bg-[#0a1019]">
          <CardContent className="space-y-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10">
              <WifiOff className="h-5 w-5 text-rose-400" />
            </div>

            <div>
              <h1 className="text-base font-semibold text-slate-100">
                Không lấy được dữ liệu thị trường
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                {error instanceof Error
                  ? error.message
                  : "Đã xảy ra lỗi không xác định."}
              </p>
            </div>

            <Button
              className="h-11 w-full"
              onClick={() => refetch()}
            >
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  const latestBar = data.bars.at(-1)
  const previousBar = data.bars.at(-2)

  const priceChange =
    latestBar && previousBar
      ? latestBar.close - previousBar.close
      : 0

  const priceChangePercent =
    previousBar?.close && latestBar
      ? (priceChange / previousBar.close) * 100
      : 0

  const marketClosed = !data.market.isOpen

  const qualityFailed =
    data.quality.status === "fail"

  return (
    <main className="min-h-dvh bg-[#05080d] pb-8 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05080d]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10">
                <Activity className="h-4 w-4 text-violet-300" />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
                  Bàn phân tích Quant M15
                </h1>

                <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                <LimitPlanPanel />
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.03]"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Làm mới dữ liệu"
          >
            <RefreshCw
              className={cn(
                "h-4 w-4",
                isFetching && "animate-spin"
              )}
            />
          </Button>
        </div>

        <div className="mx-auto max-w-[1600px] overflow-x-auto px-3 pb-3 sm:px-6 lg:px-8">
          <div className="flex min-w-max items-center gap-2">
            <Badge className="border border-amber-400/20 bg-amber-400/10 text-amber-200">
              XAU/USD
            </Badge>

            <Badge className="border border-violet-400/20 bg-violet-400/10 text-violet-200">
              M15
            </Badge>

            <Badge
              className={cn(
                "border",
                marketClosed
                  ? "border-slate-500/20 bg-slate-500/10 text-slate-300"
                  : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
              )}
            >
              {marketClosed
                ? "Ngoài phiên giao dịch"
                : "Đang trong phiên"}
            </Badge>

            <Badge className="border border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
              Twelve Data
            </Badge>

            <Badge className="border border-white/10 bg-white/[0.03] text-slate-400">
              Giờ Việt Nam
            </Badge>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="border-white/[0.07] bg-[#0a1019]">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Giá tham chiếu
              </p>

              <p className="mt-2 font-mono text-xl font-semibold tracking-tight sm:text-2xl">
                {formatPrice(latestBar?.close)}
              </p>

              <p
                className={cn(
                  "mt-1 text-xs",
                  priceChange >= 0
                    ? "text-teal-400"
                    : "text-rose-400"
                )}
              >
                {priceChange >= 0 ? "+" : ""}
                {priceChange.toFixed(2)} ·{" "}
                {priceChangePercent.toFixed(3)}%
              </p>
            </CardContent>
          </Card>

          <Card className="border-white/[0.07] bg-[#0a1019]">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Trạng thái dữ liệu
              </p>

              <div className="mt-3 flex items-center gap-2">
                {qualityFailed ? (
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-300" />
                )}

                <span className="text-sm font-medium">
                  {qualityFailed
                    ? "Không đạt"
                    : data.quality.status === "warning"
                      ? "Cần chú ý"
                      : "Đạt"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {data.quality.tradableBars}/
                {data.quality.totalBars} nến sử dụng
              </p>
            </CardContent>
          </Card>

          <Card className="border-white/[0.07] bg-[#0a1019]">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Chế độ giá
              </p>

              <div className="mt-3 flex items-center gap-2">
                <Database className="h-4 w-4 text-cyan-300" />
                <span className="text-sm font-medium">
                  Giá tổng hợp
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Không phải báo giá XM
              </p>
            </CardContent>
          </Card>

          <Card className="border-white/[0.07] bg-[#0a1019]">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Cập nhật gần nhất
              </p>

              <div className="mt-3 flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-violet-300" />
                <span className="text-sm font-medium">
                  {formatUpdateTime(data.receivedAt)}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Tự làm mới theo trạng thái phiên
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="min-w-0 overflow-hidden border-white/[0.07] bg-[#070b12]">
            <CardHeader className="border-b border-white/[0.06] px-4 py-3 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-medium sm:text-base">
                    Địa hình giá M15
                  </CardTitle>

                  <p className="mt-1 text-xs text-slate-500">
                    Nến hiển thị theo giờ Việt Nam
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  {marketClosed ? (
                    <WifiOff className="h-4 w-4" />
                  ) : (
                    <Wifi className="h-4 w-4 text-teal-400" />
                  )}

                  <span className="hidden sm:inline">
                    {marketClosed
                      ? "Giá ngoài phiên"
                      : "Đang cập nhật"}
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <XauUsdChart bars={data.bars} />
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border-white/[0.07] bg-[#0a1019]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-sm font-medium">
                    Kế hoạch lệnh chờ
                  </CardTitle>

                  <Badge className="border border-violet-400/20 bg-violet-400/10 text-violet-200">
                    Quan sát
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {[
                  "Chất lượng vùng",
                  "Khả năng khớp",
                  "Rủi ro bị chọn ngược",
                  "Kỳ vọng sau chi phí",
                ].map((label) => (
                  <div
                    key={label}
                    className="flex min-h-11 items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3"
                  >
                    <span className="text-xs text-slate-400">
                      {label}
                    </span>

                    <span className="text-xs font-medium text-slate-600">
                      Chưa tính
                    </span>
                  </div>
                ))}

                <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.06] p-3">
                  <p className="text-xs leading-5 text-amber-100/80">
                    Hệ thống chưa sinh kế hoạch vì hiện
                    không có nến trong phiên giao dịch.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-white/[0.07] bg-[#0a1019]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">
                  Sổ bằng chứng
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-2">
                <div className="flex gap-3 rounded-xl border border-teal-400/10 bg-teal-400/[0.04] p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />

                  <p className="text-xs leading-5 text-slate-300">
                    API phản hồi thành công và cấu trúc
                    OHLC hợp lệ.
                  </p>
                </div>

                {data.quality.issues.map((issue) => (
                  <div
                    key={`${issue.code}-${issue.count ?? 0}`}
                    className="flex gap-3 rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-3"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />

                    <p className="text-xs leading-5 text-slate-300">
                      {issue.message}
                    </p>
                  </div>
                ))}

                <div className="flex gap-3 rounded-xl border border-violet-400/10 bg-violet-400/[0.04] p-3">
                  <Target className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />

                  <p className="text-xs leading-5 text-slate-300">
                    Giá hiện tại là giá tổng hợp, chưa
                    phải bid/ask thực tế của XM.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <Card className="overflow-hidden border-white/[0.07] bg-[#0a1019]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Vòng đời kế hoạch
            </CardTitle>
          </CardHeader>

          <CardContent className="overflow-x-auto pb-4">
            <div className="grid min-w-[620px] grid-cols-5 gap-2">
              {lifecycleSteps.map((step, index) => (
                <div
                  key={step}
                  className={cn(
                    "relative flex min-h-14 items-center justify-center rounded-xl border px-3 text-center text-xs font-medium",
                    index === 0
                      ? "border-violet-400/30 bg-violet-400/10 text-violet-200"
                      : "border-white/[0.06] bg-white/[0.02] text-slate-600"
                  )}
                >
                  {step}

                  {index < lifecycleSteps.length - 1 && (
                    <span className="absolute -right-2 z-10 h-px w-2 bg-white/10" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}