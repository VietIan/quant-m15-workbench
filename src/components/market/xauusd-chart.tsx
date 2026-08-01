"use client"

import { useEffect, useRef } from "react"
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  type CandlestickData,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts"

import type { MarketBar } from "@/types/market"

type XauUsdChartProps = {
  bars: MarketBar[]
}

function parseUtcTimestamp(
  time: string
): UTCTimestamp | null {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

const hasTimezone =
  normalized.endsWith("Z") ||
  /[+-]\d{2}:\d{2}$/.test(normalized)

const date = new Date(
  hasTimezone ? normalized : `${normalized}Z`
)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return Math.floor(
    date.getTime() / 1000
  ) as UTCTimestamp
}

function convertChartTimeToDate(time: Time): Date {
  if (typeof time === "number") {
    return new Date(time * 1000)
  }

  if (typeof time === "string") {
    return new Date(`${time}T00:00:00Z`)
  }

  return new Date(
    Date.UTC(time.year, time.month - 1, time.day)
  )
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
}: XauUsdChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container || bars.length === 0) {
      return
    }

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,

      layout: {
        background: {
          type: ColorType.Solid,
          color: "#070b12",
        },
        textColor: "#7f8da3",
        fontFamily:
          "var(--font-sans), system-ui, sans-serif",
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
        vertLines: {
          color: "rgba(148, 163, 184, 0.055)",
        },
        horzLines: {
          color: "rgba(148, 163, 184, 0.055)",
        },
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
        scaleMargins: {
          top: 0.12,
          bottom: 0.12,
        },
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

    const candleSeries = chart.addSeries(
      CandlestickSeries,
      {
        upColor: "#2dd4bf",
        downColor: "#fb7185",

        borderUpColor: "#2dd4bf",
        borderDownColor: "#fb7185",

        wickUpColor: "#5eead4",
        wickDownColor: "#fda4af",

        priceFormat: {
          type: "price",
          precision: 2,
          minMove: 0.01,
        },
      }
    )

    const chartData = bars
      .map(
        (
          bar
        ): CandlestickData<UTCTimestamp> | null => {
          const timestamp = parseUtcTimestamp(bar.time)

          if (timestamp === null) {
            return null
          }

          return {
            time: timestamp,
            open: bar.open,
            high: bar.high,
            low: bar.low,
            close: bar.close,
          }
        }
      )
      .filter(
        (
          bar
        ): bar is CandlestickData<UTCTimestamp> =>
          bar !== null
      )

    candleSeries.setData(chartData)
    chart.timeScale().fitContent()

    const resizeObserver = new ResizeObserver(
      ([entry]) => {
        if (!entry) {
          return
        }

        chart.applyOptions({
          width: Math.floor(entry.contentRect.width),
          height: Math.floor(entry.contentRect.height),
        })
      }
    )

    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
      chart.remove()
    }
  }, [bars])

  if (bars.length === 0) {
    return (
      <div className="flex h-[320px] items-center justify-center text-sm text-slate-500 sm:h-[420px]">
        Chưa có dữ liệu nến
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="h-[320px] w-full sm:h-[420px] xl:h-[480px]"
    />
  )
}