"use client"

import { useEffect, useRef } from "react"
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  LineSeries,
  type CandlestickData,
  type LineData,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts"

import type { MarketBar } from "@/types/market"
import type { QuantAnalysis } from "@/hooks/use-quant-analysis"
import type { QuantDecision } from "@/lib/quant/decision"
import { emaSeries } from "@/lib/quant/indicators"
import { RsiPane } from "@/components/market/rsi-pane"

type XauUsdChartProps = {
  bars: MarketBar[]
  analysis?: QuantAnalysis
  decision?: QuantDecision
  livePrice?: number
}

function parseUtcTimestamp(time: string): UTCTimestamp | null {
  const normalized = time.includes("T") ? time : time.replace(" ", "T")
  const hasTimezone =
    normalized.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(normalized)

  const date = new Date(hasTimezone ? normalized : `${normalized}Z`)
  if (Number.isNaN(date.getTime())) return null

  return Math.floor(date.getTime() / 1000) as UTCTimestamp
}

function convertChartTimeToDate(time: Time): Date {
  if (typeof time === "number") return new Date(time * 1000)
  if (typeof time === "string") return new Date(`${time}T00:00:00Z`)
  return new Date(Date.UTC(time.year, time.month - 1, time.day))
}

function formatFullTime(time: Time): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(convertChartTimeToDate(time))
}

function formatTickTime(time: Time): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(convertChartTimeToDate(time))
}

export function XauUsdChart({
  bars,
  analysis,
  decision,
  livePrice,
}: XauUsdChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || bars.length === 0) return

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,

      layout: {
        background: { type: ColorType.Solid, color: "#070b12" },
        textColor: "#7f8da3",
        fontFamily: "var(--font-sans), system-ui, sans-serif",
      },

      localization: {
        locale: "vi-VN",
        priceFormatter: (price: number) =>
          price.toLocaleString("vi-VN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        timeFormatter: formatFullTime,
      },

      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.055)" },
        horzLines: { color: "rgba(148, 163, 184, 0.055)" },
      },

      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: "rgba(167, 139, 250, 0.55)",
          labelBackgroundColor: "#7c3aed",
        },
        horzLine: {
          color: "rgba(167, 139, 250, 0.55)",
          labelBackgroundColor: "#7c3aed",
        },
      },

      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },

      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 3,
        barSpacing: 8,
        minBarSpacing: 4,
        tickMarkFormatter: formatTickTime,
      },
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#2dd4bf",
      downColor: "#fb7185",
      borderUpColor: "#2dd4bf",
      borderDownColor: "#fb7185",
      wickUpColor: "#5eead4",
      wickDownColor: "#fda4af",
      priceFormat: { type: "price", precision: 2, minMove: 0.01 },
    })

    const chartData = bars
      .map((bar): CandlestickData<UTCTimestamp> | null => {
        const timestamp = parseUtcTimestamp(bar.time)
        if (timestamp === null) return null
        return {
          time: timestamp,
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
        }
      })
      .filter((bar): bar is CandlestickData<UTCTimestamp> => bar !== null)

    candleSeries.setData(chartData)

    // Calculate & draw EMA 20, 50, 200 lines
    const closes = bars.map((b) => b.close)
    const ema20Data: LineData<UTCTimestamp>[] = []
    const ema50Data: LineData<UTCTimestamp>[] = []
    const ema200Data: LineData<UTCTimestamp>[] = []

    const ema20s = emaSeries(closes, 20)
    const ema50s = emaSeries(closes, 50)
    const ema200s = emaSeries(closes, 200)

    for (let i = 0; i < bars.length; i++) {
      const ts = parseUtcTimestamp(bars[i].time)
      if (ts === null) continue

      if (ema20s[i] !== null) ema20Data.push({ time: ts, value: ema20s[i]! })
      if (ema50s[i] !== null) ema50Data.push({ time: ts, value: ema50s[i]! })
      if (ema200s[i] !== null) ema200Data.push({ time: ts, value: ema200s[i]! })
    }

    if (ema20Data.length > 0) {
      const lineEma20 = chart.addSeries(LineSeries, {
        color: "#38bdf8",
        lineWidth: 1,
        title: "EMA 20",
      })
      lineEma20.setData(ema20Data)
    }

    if (ema50Data.length > 0) {
      const lineEma50 = chart.addSeries(LineSeries, {
        color: "#fbbf24",
        lineWidth: 1,
        title: "EMA 50",
      })
      lineEma50.setData(ema50Data)
    }

    if (ema200Data.length > 0) {
      const lineEma200 = chart.addSeries(LineSeries, {
        color: "#c084fc",
        lineWidth: 2,
        title: "EMA 200",
      })
      lineEma200.setData(ema200Data)
    }

    // Draw Price Lines for Plan (Entry, SL, TP, Zone bounds)
    const plan = decision?.recommendedPlan ?? analysis?.plans.buyLimit
    if (plan && plan.state !== "invalid") {
      candleSeries.createPriceLine({
        price: plan.entry,
        color: "#f59e0b",
        lineWidth: 2,
        lineStyle: 0, // Solid
        axisLabelVisible: true,
        title: `ENTRY (${plan.side === "buy-limit" ? "BUY" : "SELL"})`,
      })

      candleSeries.createPriceLine({
        price: plan.stopLoss,
        color: "#f43f5e",
        lineWidth: 2,
        lineStyle: 0,
        axisLabelVisible: true,
        title: "STOP LOSS",
      })

      candleSeries.createPriceLine({
        price: plan.target,
        color: "#10b981",
        lineWidth: 2,
        lineStyle: 0,
        axisLabelVisible: true,
        title: "TARGET (TP)",
      })

      candleSeries.createPriceLine({
        price: plan.zoneLow,
        color: "rgba(245, 158, 11, 0.4)",
        lineWidth: 1,
        lineStyle: 2, // Dashed
        axisLabelVisible: false,
        title: "Zone Low",
      })

      candleSeries.createPriceLine({
        price: plan.zoneHigh,
        color: "rgba(245, 158, 11, 0.4)",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: false,
        title: "Zone High",
      })
    }

    if (livePrice !== undefined && livePrice > 0) {
      candleSeries.createPriceLine({
        price: livePrice,
        color: "#38bdf8",
        lineWidth: 1,
        lineStyle: 1, // Dotted
        axisLabelVisible: true,
        title: "LIVE STREAM",
      })
    }

    chart.timeScale().fitContent()

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry) return
      chart.applyOptions({
        width: Math.floor(entry.contentRect.width),
        height: Math.floor(entry.contentRect.height),
      })
    })

    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
      chart.remove()
    }
  }, [bars, analysis, decision, livePrice])

  if (bars.length === 0) {
    return (
      <div className="flex h-[320px] items-center justify-center text-sm text-slate-500 sm:h-[420px]">
        Chưa có dữ liệu nến
      </div>
    )
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/[0.06]">
      {/* Candlestick + EMA + Plan lines Chart */}
      <div
        ref={containerRef}
        className="h-[300px] w-full sm:h-[380px] xl:h-[440px]"
      />

      {/* Sub-pane RSI (14) */}
      <RsiPane bars={bars} />
    </div>
  )
}
