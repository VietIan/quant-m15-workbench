"use client"

import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Database,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Wifi,
  WifiOff,
} from "lucide-react"

import { XauUsdChart } from "@/components/market/xauusd-chart"
import { LimitPlanPanel } from "@/components/plans/limit-plan-panel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuantAnalysis } from "@/hooks/use-quant-analysis"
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

function formatTime(time: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(time))
}

function IndicatorTile({
  label,
  value,
  tone = "normal",
}: {
  label: string
  value: string
  tone?: "normal" | "positive" | "negative" | "warning"
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
      <p className="truncate text-[10px] uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p
        className={cn(
          "mt-2 truncate font-mono text-sm font-semibold",
          tone === "positive" && "text-teal-300",
          tone === "negative" && "text-rose-300",
          tone === "warning" && "text-amber-300",
          tone === "normal" && "text-slate-200"
        )}
      >
        {value}
      </p>
    </div>
  )
}

function LoadingScreen() {
  return (
    <main className="min-h-dvh bg-[#05080d] p-3 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-4">
        <Skeleton className="h-24 rounded-2xl" />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-[520px] rounded-2xl" />
        </div>
      </div>
    </main>
  )
}

export function QuantWorkbench() {
  const marketQuery = useXauUsdMarket()
  const quantQuery = useQuantAnalysis()

  if (marketQuery.isPending) {
    return <LoadingScreen />
  }

  if (marketQuery.error || !marketQuery.data) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#05080d] p-4">
        <Card className="w-full max-w-md border-rose-500/20 bg-[#0a1019]">
          <CardContent className="space-y-4 p-5">
            <WifiOff className="h-8 w-8 text-rose-400" />

            <div>
              <h1 className="font-semibold text-slate-100">
                Không đọc được dữ liệu thị trường
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                {marketQuery.error instanceof Error
                  ? marketQuery.error.message
                  : "Đã xảy ra lỗi không xác định."}
              </p>
            </div>

            <Button
              className="h-11 w-full"
              onClick={() => marketQuery.refetch()}
            >
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  const market = marketQuery.data
  const quant = quantQuery.data?.analysis

  const latestBar = market.bars.at(-1)
  const previousBar = market.bars.at(-2)

  const priceChange =
    latestBar && previousBar
      ? latestBar.close - previousBar.close
      : 0

  const priceChangePercent =
    latestBar && previousBar?.close
      ? (priceChange / previousBar.close) * 100
      : 0

  const marketClosed = !market.market.isOpen

  const hasArmedPlan =
    quant?.plans.buyLimit.state === "armed" ||
    quant?.plans.sellLimit.state === "armed"

  const activeLifecycleIndex = hasArmedPlan ? 1 : 0

  const refreshing =
    marketQuery.isFetching ||
    quantQuery.isFetching

  const refreshAll = () => {
    void Promise.all([
      marketQuery.refetch(),
      quantQuery.refetch(),
    ])
  }

  const regimeLabel =
    quant?.regime.type === "uptrend"
      ? "Xu hướng tăng"
      : quant?.regime.type === "downtrend"
        ? "Xu hướng giảm"
        : "Đi ngang"

  return (
    <main className="min-h-dvh bg-[#05080d] pb-24 text-slate-100 sm:pb-8">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05080d]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10">
              <Activity className="h-4 w-4 text-violet-300" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold sm:text-base">
                Bàn phân tích Quant M15
              </h1>

              <p className="truncate text-[10px] text-slate-500 sm:text-xs">
                XAU/USD · lệnh chờ theo bằng chứng
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.03]"
            onClick={refreshAll}
            disabled={refreshing}
            aria-label="Làm mới toàn bộ dữ liệu"
          >
            <RefreshCw
              className={cn(
                "h-4 w-4",
                refreshing && "animate-spin"
              )}
            />
          </Button>
        </div>

        <div className="mx-auto max-w-[1600px] overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:px-6 sm:pb-3 lg:px-8 [&::-webkit-scrollbar]:hidden">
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
                  : "border-teal-400/20 bg-teal-400/10 text-teal-300"
              )}
            >
              {marketClosed
                ? "Ngoài phiên"
                : "Đang giao dịch"}
            </Badge>

            <Badge className="border border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
              Supabase
            </Badge>

            <Badge className="border border-white/10 bg-white/[0.03] text-slate-400">
              Quant v0.1
            </Badge>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:px-6 lg:px-8">
        <section className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Giá đóng cửa gần nhất
              </p>

              <p className="mt-2 font-mono text-2xl font-semibold">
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

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Chế độ thị trường
              </p>

              <div className="mt-3 flex items-center gap-2">
                {quant?.regime.type === "uptrend" ? (
                  <TrendingUp className="h-4 w-4 text-teal-400" />
                ) : quant?.regime.type === "downtrend" ? (
                  <TrendingDown className="h-4 w-4 text-rose-400" />
                ) : (
                  <Gauge className="h-4 w-4 text-amber-300" />
                )}

                <span className="text-sm font-medium">
                  {quant ? regimeLabel : "Đang tính"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Sức mạnh{" "}
                {quant
                  ? quant.regime.strengthScore.toFixed(0)
                  : "—"}
                /100
              </p>
            </CardContent>
          </Card>

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Sức khỏe dữ liệu
              </p>

              <div className="mt-3 flex items-center gap-2">
                <ShieldCheck
                  className={cn(
                    "h-4 w-4",
                    market.quality.status === "fail"
                      ? "text-rose-400"
                      : market.quality.status === "warning"
                        ? "text-amber-300"
                        : "text-teal-400"
                  )}
                />

                <span className="text-sm font-medium">
                  {market.quality.status === "fail"
                    ? "Không đạt"
                    : market.quality.status === "warning"
                      ? "Cần chú ý"
                      : "Đạt"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {market.bars.length} nến đã chuẩn hóa
              </p>
            </CardContent>
          </Card>

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">
                Nến cuối cùng
              </p>

              <div className="mt-3 flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-violet-300" />

                <span className="text-sm font-medium">
                  {latestBar
                    ? formatTime(latestBar.time)
                    : "—"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Giờ Việt Nam
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="min-w-0 space-y-4">
            <Card
              id="thi-truong"
              className="scroll-mt-28 overflow-hidden border-white/[0.07] bg-[#070b12]"
            >
              <CardHeader className="border-b border-white/[0.06] px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm font-medium sm:text-base">
                      Địa hình giá M15
                    </CardTitle>

                    <p className="mt-1 text-xs text-slate-500">
                      Dữ liệu sạch từ Supabase · giờ Việt Nam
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
                        ? "Ngoài phiên"
                        : "Đang cập nhật"}
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                <XauUsdChart bars={market.bars} />
              </CardContent>
            </Card>

            <Card className="border-white/[0.07] bg-[#0a1019]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-sm font-medium">
                    Dấu vết định lượng
                  </CardTitle>

                  <Badge className="border border-white/10 bg-white/[0.03] text-slate-400">
                    {quant?.barCount ?? "—"} nến
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                {quantQuery.isPending ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <Skeleton
                        key={index}
                        className="h-16 rounded-xl"
                      />
                    ))}
                  </div>
                ) : quant ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <IndicatorTile
                      label="EMA 20"
                      value={formatPrice(quant.indicators.ema20)}
                    />

                    <IndicatorTile
                      label="EMA 50"
                      value={formatPrice(quant.indicators.ema50)}
                    />

                    <IndicatorTile
                      label="EMA 200"
                      value={formatPrice(quant.indicators.ema200)}
                    />

                    <IndicatorTile
                      label="RSI 14"
                      value={quant.indicators.rsi14.toFixed(2)}
                      tone={
                        quant.indicators.rsi14 >= 70
                          ? "negative"
                          : quant.indicators.rsi14 <= 30
                            ? "positive"
                            : "normal"
                      }
                    />

                    <IndicatorTile
                      label="ATR 14"
                      value={quant.indicators.atr14.toFixed(2)}
                    />

                    <IndicatorTile
                      label="Phân vị biến động"
                      value={`${quant.indicators.volatilityPercentile.toFixed(0)}%`}
                      tone={
                        quant.indicators.volatilityPercentile >= 80
                          ? "warning"
                          : "normal"
                      }
                    />
                  </div>
                ) : (
                  <p className="text-sm text-rose-300">
                    Không đọc được dấu vết Quant.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <aside
            id="ke-hoach"
            className="scroll-mt-28 space-y-4 xl:sticky xl:top-28"
          >
            <LimitPlanPanel />

            <Card
              id="bang-chung"
              className="scroll-mt-28 border-white/[0.07] bg-[#0a1019]"
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">
                  Sức khỏe và nguồn dữ liệu
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-2">
                <div className="flex gap-3 rounded-xl border border-teal-400/10 bg-teal-400/[0.04] p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />

                  <p className="text-xs leading-5 text-slate-300">
                    Dashboard đang đọc nến đã lưu và chuẩn hóa trong Supabase.
                  </p>
                </div>

                {market.quality.issues.map((issue) => (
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
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />

                  <p className="text-xs leading-5 text-slate-300">
                    Twelve Data là giá tổng hợp, không phải bid/ask thực tế của XM.
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>
        </section>

        <Card className="overflow-hidden border-white/[0.07] bg-[#0a1019]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Vòng đời kế hoạch
            </CardTitle>
          </CardHeader>

          <CardContent className="overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid min-w-[620px] grid-cols-5 gap-2">
              {lifecycleSteps.map((step, index) => (
                <div
                  key={step}
                  className={cn(
                    "relative flex min-h-14 items-center justify-center rounded-xl border px-3 text-center text-xs font-medium",
                    index === activeLifecycleIndex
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

      <nav className="fixed inset-x-3 bottom-3 z-50 grid h-14 grid-cols-3 rounded-2xl border border-white/10 bg-[#0a1019]/95 p-1 shadow-2xl shadow-black/50 backdrop-blur-xl sm:hidden">
        <a
          href="#thi-truong"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <BarChart3 className="h-4 w-4" />
          Thị trường
        </a>

        <a
          href="#ke-hoach"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <Target className="h-4 w-4" />
          Lệnh chờ
        </a>

        <a
          href="#bang-chung"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <ShieldCheck className="h-4 w-4" />
          Dữ liệu
        </a>
      </nav>
    </main>
  )
}