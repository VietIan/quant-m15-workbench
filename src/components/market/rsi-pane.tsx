"use client"

import { useEffect, useRef } from "react"
import {
  ColorType,
  createChart,
  LineSeries,
  type LineData,
  type UTCTimestamp,
} from "lightweight-charts"

import type { MarketBar } from "@/types/market"
import { rsiSeries } from "@/lib/quant/indicators"

type RsiPaneProps = {
  bars: MarketBar[]
}

function parseUtcTimestamp(time: string): UTCTimestamp | null {
  const normalized = time.includes("T") ? time : time.replace(" ", "T")
  const hasTimezone =
    normalized.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(normalized)

  const date = new Date(hasTimezone ? normalized : `${normalized}Z`)
  if (Number.isNaN(date.getTime())) return null

  return Math.floor(date.getTime() / 1000) as UTCTimestamp
}

export function RsiPane({ bars }: RsiPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || bars.length < 15) return

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,

      layout: {
        background: { type: ColorType.Solid, color: "#070b12" },
        textColor: "#7f8da3",
        fontFamily: "var(--font-sans), system-ui, sans-serif",
      },

      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.055)" },
        horzLines: { color: "rgba(148, 163, 184, 0.055)" },
      },

      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },

      timeScale: {
        visible: false,
      },
    })

    const rsiLineSeries = chart.addSeries(LineSeries, {
      color: "#c084fc",
      lineWidth: 1,
      priceFormat: {
        type: "price",
        precision: 1,
        minMove: 0.1,
      },
    })

    const closes = bars.map((b) => b.close)
    const rsiValues = rsiSeries(closes, 14)

    const rsiData: LineData<UTCTimestamp>[] = []

    for (let i = 0; i < bars.length; i++) {
      const val = rsiValues[i]
      if (val !== null && val !== undefined) {
        const ts = parseUtcTimestamp(bars[i].time)
        if (ts !== null) {
          rsiData.push({ time: ts, value: val })
        }
      }
    }

    rsiLineSeries.setData(rsiData)

    // Add threshold lines at 70 (Overbought) and 30 (Oversold)
    rsiLineSeries.createPriceLine({
      price: 70,
      color: "rgba(251, 113, 133, 0.6)",
      lineWidth: 1,
      lineStyle: 2, // Dashed
      axisLabelVisible: true,
      title: "70 Quá mua",
    })

    rsiLineSeries.createPriceLine({
      price: 30,
      color: "rgba(45, 212, 191, 0.6)",
      lineWidth: 1,
      lineStyle: 2, // Dashed
      axisLabelVisible: true,
      title: "30 Quá bán",
    })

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
  }, [bars])

  return (
    <div className="relative border-t border-white/[0.06] bg-[#070b12] p-2">
      <div className="mb-1 flex items-center justify-between px-2 text-[10px] text-slate-400">
        <span className="font-semibold text-purple-300">RSI (14)</span>
        <span>Quá mua 70 · Quá bán 30</span>
      </div>

      <div ref={containerRef} className="h-[100px] w-full sm:h-[120px]" />
    </div>
  )
}
