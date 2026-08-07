"use client"

import {
  Activity,
  BarChart3,
  BookOpen,
  Calculator,
  Clock3,
  FlaskConical,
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
import { DataHealthPanel } from "@/components/health/data-health-panel"
import { BacktestPanel } from "@/components/backtest/backtest-panel"
import { RiskCalculator } from "@/components/xm/risk-calculator"
import { JournalPanel } from "@/components/journal/journal-panel"
import { DecisionHero } from "@/components/decision/decision-hero"
import { DecisionReasons } from "@/components/decision/decision-reasons"
import { NotificationBell } from "@/components/pwa/notification-settings"
import { LanguageSwitcher } from "@/components/pwa/language-switcher"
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
import { useRealtimeXauusd } from "@/hooks/use-realtime-xauusd"
import { useLocale } from "@/components/providers/locale-provider"
import { cn } from "@/lib/utils"

const BUILD_SHA = process.env.NEXT_PUBLIC_BUILD_SHA ?? "local"
const BUILD_ENV = process.env.NEXT_PUBLIC_BUILD_ENV ?? "development"

function formatPrice(price?: number): string {
  if (price === undefined) return "—"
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
  const { t } = useLocale()
  const marketQuery = useXauUsdMarket()
  const quantQuery = useQuantAnalysis()
  const realtime = useRealtimeXauusd()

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
                {t("error.noData")}
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                {marketQuery.error instanceof Error
                  ? marketQuery.error.message
                  : t("error.unknown")}
              </p>
            </div>

            <Button
              className="h-11 w-full"
              onClick={() => marketQuery.refetch()}
            >
              {t("error.retry")}
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  const market = marketQuery.data
  const quant = quantQuery.data?.analysis
  const decision = quantQuery.data?.decision

  const latestBar = market.bars.at(-1)
  const previousBar = market.bars.at(-2)

  const livePrice = realtime.latestTick?.price ?? latestBar?.close

  const priceChange =
    livePrice && previousBar ? livePrice - previousBar.close : 0

  const priceChangePercent =
    livePrice && previousBar?.close
      ? (priceChange / previousBar.close) * 100
      : 0

  const marketClosed = !market.market.isOpen

  const refreshing =
    marketQuery.isFetching || quantQuery.isFetching

  const refreshAll = () => {
    void Promise.all([marketQuery.refetch(), quantQuery.refetch()])
  }

  const regimeLabel =
    quant?.regime.type === "uptrend"
      ? t("kpi.regime.uptrend")
      : quant?.regime.type === "downtrend"
        ? t("kpi.regime.downtrend")
        : t("kpi.regime.range")

  return (
    <main className="min-h-dvh bg-[#05080d] pb-24 text-slate-100 sm:pb-8">
      {/* ── HEADER ── */}
      <header className="pwa-standalone-header sticky top-0 z-40 border-b border-white/[0.06] bg-[#05080d]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10">
              <Activity className="h-4 w-4 text-violet-300" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold sm:text-base">
                {t("app.title")}
              </h1>

              <p className="truncate text-[10px] text-slate-500 sm:text-xs">
                {t("app.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <NotificationBell />

            <span className="hidden rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-slate-600 sm:inline">
              {BUILD_SHA}
              {BUILD_ENV === "development" && " · dev"}
            </span>

            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.03]"
              onClick={refreshAll}
              disabled={refreshing}
              aria-label={t("header.refresh")}
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
              />
            </Button>
          </div>
        </div>

        <div className="mx-auto max-w-[1600px] overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:px-6 sm:pb-3 lg:px-8 [&::-webkit-scrollbar]:hidden">
          <div className="flex min-w-max items-center gap-2">
            <Badge className="border border-amber-400/20 bg-amber-400/10 text-amber-200">
              XAU/USD
            </Badge>

            <Badge className="border border-violet-400/20 bg-violet-400/10 text-violet-200">
              M15
            </Badge>

            {realtime.isConnected ? (
              <Badge className="border border-teal-400/30 bg-teal-400/15 text-teal-300 animate-pulse">
                <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-teal-400 inline-block" />
                {t("header.badge.live")}
              </Badge>
            ) : (
              <Badge className="border border-slate-500/20 bg-slate-500/10 text-slate-400">
                {t("header.badge.db")}
              </Badge>
            )}

            <Badge
              className={cn(
                "border",
                marketClosed
                  ? "border-slate-500/20 bg-slate-500/10 text-slate-300"
                  : "border-teal-400/20 bg-teal-400/10 text-teal-300"
              )}
            >
              {marketClosed ? t("header.badge.closed") : t("header.badge.trading")}
            </Badge>

            <Badge className="border border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
              Supabase
            </Badge>

            <Badge className="border border-white/10 bg-white/[0.03] text-slate-400">
              Quant v0.1
            </Badge>

            <Badge className="border border-white/[0.06] bg-white/[0.02] font-mono text-slate-600 sm:hidden">
              {BUILD_SHA}
            </Badge>
          </div>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:px-6 lg:px-8">
        {/* KPI Cards */}
        <section
          id="tong-quan"
          className="scroll-mt-28 -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
        >
          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-1 text-xs text-slate-500">
                <span>{realtime.isConnected ? t("kpi.livePrice") : t("kpi.lastClose")}</span>
                {realtime.isConnected && (
                  <span className="rounded bg-teal-400/10 px-1 py-0.5 text-[9px] font-semibold text-teal-300">
                    {t("kpi.realtimeTick")}
                  </span>
                )}
              </div>

              <p
                className={cn(
                  "mt-2 font-mono text-2xl font-semibold transition-colors duration-300",
                  realtime.latestTick?.changeDirection === "up" && "text-teal-300",
                  realtime.latestTick?.changeDirection === "down" && "text-rose-300"
                )}
              >
                {formatPrice(livePrice)}
              </p>

              <p
                className={cn(
                  "mt-1 text-xs",
                  priceChange >= 0 ? "text-teal-400" : "text-rose-400"
                )}
              >
                {priceChange >= 0 ? "+" : ""}
                {priceChange.toFixed(2)} · {priceChangePercent.toFixed(3)}%
              </p>
            </CardContent>
          </Card>

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">{t("kpi.regime")}</p>

              <div className="mt-3 flex items-center gap-2">
                {quant?.regime.type === "uptrend" ? (
                  <TrendingUp className="h-4 w-4 text-teal-400" />
                ) : quant?.regime.type === "downtrend" ? (
                  <TrendingDown className="h-4 w-4 text-rose-400" />
                ) : (
                  <Gauge className="h-4 w-4 text-amber-300" />
                )}

                <span className="text-sm font-medium">
                  {quant ? regimeLabel : t("kpi.regime.calculating")}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {t("kpi.regime.strength")} {quant ? quant.regime.strengthScore.toFixed(0) : "—"}/100
              </p>
            </CardContent>
          </Card>

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">{t("kpi.dataHealth")}</p>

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
                    ? t("kpi.dataHealth.fail")
                    : market.quality.status === "warning"
                      ? t("kpi.dataHealth.warning")
                      : t("kpi.dataHealth.pass")}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {market.bars.length} {t("kpi.dataHealth.bars")}
              </p>
            </CardContent>
          </Card>

          <Card className="w-[78vw] shrink-0 snap-center border-white/[0.07] bg-[#0a1019] sm:w-auto">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">{t("kpi.lastBar")}</p>

              <div className="mt-3 flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-violet-300" />

                <span className="text-sm font-medium">
                  {latestBar ? formatTime(latestBar.time) : "—"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">{t("kpi.lastBar.timezone")}</p>
            </CardContent>
          </Card>
        </section>

        {/* ── 1. KHỐI KẾT LUẬN HERO (ĐƯA ĐẦU TIÊN TRÊN CẢ MOBILE LẪN DESKTOP) ── */}
        {decision && (
          <section className="space-y-4">
            <DecisionHero decision={decision} />
            <DecisionReasons decision={decision} />
          </section>
        )}

        {/* Main layout: Left (Chart + Indicators) & Right (Plan details + Health + Secondary Tools) */}
        <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          {/* Left column: Chart + RSI + Indicators */}
          <div className="min-w-0 space-y-4">
            <Card
              id="thi-truong"
              className="scroll-mt-28 overflow-hidden border-white/[0.07] bg-[#070b12]"
            >
              <CardHeader className="border-b border-white/[0.06] px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm font-medium sm:text-base">
                      {t("chart.title")}
                    </CardTitle>

                    <p className="mt-1 text-xs text-slate-500">
                      {t("chart.subtitle")} ·{" "}
                      <span className="text-slate-600">
                        {t("chart.source")}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {marketClosed ? (
                      <Clock3 className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Wifi className="h-4 w-4 text-teal-400" />
                    )}

                    <span className="hidden sm:inline">
                      {marketClosed ? t("chart.closed") : t("chart.updating")}
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                <XauUsdChart
                  bars={market.bars}
                  analysis={quant}
                  decision={decision}
                  livePrice={realtime.latestTick?.price}
                />
              </CardContent>
            </Card>

            {/* Indicators */}
            <Card className="border-white/[0.07] bg-[#0a1019]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-sm font-medium">
                    {t("indicators.title")}
                  </CardTitle>

                  <Badge className="border border-white/10 bg-white/[0.03] text-slate-400">
                    {quant?.barCount ?? "—"} {t("indicators.bars")}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                {quantQuery.isPending ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <Skeleton key={index} className="h-16 rounded-xl" />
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
                      label={t("indicators.volatility")}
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
                    {t("indicators.error")}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Mobile: Backtest + Risk Calculator + Journal + Notifications */}
            <div className="space-y-4 xl:hidden">
              <DataHealthPanel />
              <BacktestPanel />
              <RiskCalculator />
              <JournalPanel />
            </div>
          </div>

          {/* Right column: Plans + Data health — sticky on desktop */}
          <aside
            id="ke-hoach"
            className="scroll-mt-28 space-y-4 xl:sticky xl:top-28"
          >
            <LimitPlanPanel />

            <div className="hidden xl:block">
              <DataHealthPanel />
            </div>

            {/* Desktop: Backtest + Risk Calculator + Journal + Notifications */}
            <div className="hidden space-y-4 xl:block">
              <BacktestPanel />
              <RiskCalculator />
              <JournalPanel />
            </div>
          </aside>
        </section>

        {/* Footer build info */}
        <footer className="border-t border-white/[0.04] py-4 text-center">
          <p className="text-[10px] text-slate-700">
            {t("app.footer")} ·{" "}
            {t("app.footer.disclaimer")} ·{" "}
            <span className="font-mono">{BUILD_SHA}</span>
            {BUILD_ENV !== "production" && (
              <span className="ml-1 text-slate-800">· {BUILD_ENV}</span>
            )}
          </p>
        </footer>
      </div>

      {/* ── BOTTOM NAV MOBILE (5 mục) ── */}
      <nav className="pwa-standalone-nav fixed inset-x-3 bottom-3 z-50 grid h-14 grid-cols-5 rounded-2xl border border-white/10 bg-[#0a1019]/95 p-1 shadow-2xl shadow-black/50 backdrop-blur-xl sm:hidden">
        <a
          href="#ket-luan-hero"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[9px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <BarChart3 className="h-4 w-4" />
          {t("nav.overview")}
        </a>

        <a
          href="#ke-hoach"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[9px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <Target className="h-4 w-4" />
          {t("nav.plan")}
        </a>

        <a
          href="#kiem-dinh"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[9px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <FlaskConical className="h-4 w-4" />
          {t("nav.backtest")}
        </a>

        <a
          href="#nhat-ky"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[9px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <BookOpen className="h-4 w-4" />
          {t("nav.journal")}
        </a>

        <a
          href="#quan-tri-rui-ro"
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[9px] text-slate-400 active:bg-white/[0.05] active:text-slate-100"
        >
          <Calculator className="h-4 w-4" />
          {t("nav.settings")}
        </a>
      </nav>
    </main>
  )
}
