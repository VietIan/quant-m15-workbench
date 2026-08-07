"use client"

import { useEffect, useRef, useState } from "react"

export type RealtimeTick = {
  price: number
  timestamp: number
  changeDirection?: "up" | "down" | "same"
}

export type RealtimeStreamState = {
  isConnected: boolean
  latestTick: RealtimeTick | null
  error: string | null
}

const STREAM_URL = "https://xauusd-websocket.vercel.app/api/xauusd/stream"

export function useRealtimeXauusd(): RealtimeStreamState {
  const [state, setState] = useState<RealtimeStreamState>({
    isConnected: false,
    latestTick: null,
    error: null,
  })

  const prevPriceRef = useRef<number | null>(null)

  useEffect(() => {
    let eventSource: EventSource | null = null
    let reconnectTimer: NodeJS.Timeout | null = null

    function connect() {
      try {
        eventSource = new EventSource(STREAM_URL)

        eventSource.onopen = () => {
          setState((prev) => ({ ...prev, isConnected: true, error: null }))
        }

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)

            if (data.type === "tick" && typeof data.price === "number") {
              const currentPrice = data.price
              const prevPrice = prevPriceRef.current

              let changeDirection: "up" | "down" | "same" = "same"
              if (prevPrice !== null) {
                if (currentPrice > prevPrice) changeDirection = "up"
                else if (currentPrice < prevPrice) changeDirection = "down"
              }

              prevPriceRef.current = currentPrice

              setState({
                isConnected: true,
                latestTick: {
                  price: currentPrice,
                  timestamp: data.timestamp ?? Date.now(),
                  changeDirection,
                },
                error: null,
              })
            }
          } catch (err) {
            console.warn("[Realtime Stream] Parse error:", err)
          }
        }

        eventSource.onerror = () => {
          setState((prev) => ({
            ...prev,
            isConnected: false,
            error: "Mất kết nối luồng giá realtime",
          }))

          if (eventSource) {
            eventSource.close()
            eventSource = null
          }

          // Thử kết nối lại sau 5s
          reconnectTimer = setTimeout(() => {
            connect()
          }, 5000)
        }
      } catch (err) {
        setState((prev) => ({
          ...prev,
          isConnected: false,
          error: err instanceof Error ? err.message : "Lỗi khởi tạo SSE",
        }))
      }
    }

    connect()

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (eventSource) {
        eventSource.close()
      }
    }
  }, [])

  return state
}
