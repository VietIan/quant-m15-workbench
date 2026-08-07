"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { useLocale } from "@/components/providers/locale-provider"
import { useQuantAnalysis } from "@/hooks/use-quant-analysis"

const ALERT_COOLDOWN = 5 * 60_000 // 5 minute cooldown between alerts
const SETTINGS_KEY = "quant-m15-alert-settings"
const LAST_ALERT_KEY = "quant-m15-last-alert"

type AlertSettings = {
  enabled: boolean
  volatilityHigh: boolean
  priceChange: boolean
  regimeChange: boolean
  rsiExtreme: boolean
  volatilityThreshold: number // percentile
  priceChangeThreshold: number // percent
}

const DEFAULT_SETTINGS: AlertSettings = {
  enabled: true,
  volatilityHigh: true,
  priceChange: true,
  regimeChange: true,
  rsiExtreme: true,
  volatilityThreshold: 80,
  priceChangeThreshold: 0.8,
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/")
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

function getSettings(): AlertSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS
  try {
    const saved = localStorage.getItem(SETTINGS_KEY)
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

function saveSettings(settings: AlertSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function canAlert(): boolean {
  const last = localStorage.getItem(LAST_ALERT_KEY)
  if (!last) return true
  return Date.now() - parseInt(last) > ALERT_COOLDOWN
}

function markAlerted() {
  localStorage.setItem(LAST_ALERT_KEY, String(Date.now()))
}

export function useMarketAlerts() {
  const [settings, setSettingsState] = useState<AlertSettings>(DEFAULT_SETTINGS)
  const [permissionState, setPermissionState] = useState<NotificationPermission>("default")
  const [pushSubscription, setPushSubscription] = useState<PushSubscription | null>(null)
  const [isSubscribing, setIsSubscribing] = useState(false)

  useEffect(() => {
    setSettingsState(getSettings())
    if ("Notification" in window) {
      setPermissionState(Notification.permission)
    }

    // Check existing push subscription
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => {
          setPushSubscription(sub)
        })
        .catch((err) => console.warn("[WebPush] Check subscription error:", err))
    }
  }, [])

  const updateSettings = useCallback((patch: Partial<AlertSettings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  const requestPermission = useCallback(async () => {
    if (!("Notification" in window)) return "denied"
    const result = await Notification.requestPermission()
    setPermissionState(result)

    if (result === "granted" && "serviceWorker" in navigator && "PushManager" in window) {
      try {
        setIsSubscribing(true)
        const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
        if (!vapidPublicKey) {
          console.warn("[WebPush] NEXT_PUBLIC_VAPID_PUBLIC_KEY is not defined")
          return result
        }

        const registration = await navigator.serviceWorker.ready
        let sub = await registration.pushManager.getSubscription()

        if (!sub) {
          sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as unknown as BufferSource,
          })
        }

        setPushSubscription(sub)

        // Send subscription to server
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub, action: "subscribe" }),
        })
      } catch (err) {
        console.error("[WebPush] Subscription error:", err)
      } finally {
        setIsSubscribing(false)
      }
    }

    return result
  }, [])

  const sendTestPush = useCallback(async (delayMs: number = 0) => {
    try {
      const registration = await navigator.serviceWorker.ready
      const sub = pushSubscription || (await registration.pushManager.getSubscription())

      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub ? sub.toJSON() : null,
          delayMs,
          payload: {
            title: "Quant M15 — Web Push Test",
            body: "⚡ Native VAPID Web Push đã hoạt động trên thiết bị của bạn!",
            url: "/?openedFromPush=1",
            tag: `test-push-${Date.now()}`,
          },
        }),
      })

      const data = await res.json()
      return data
    } catch (err) {
      console.error("[WebPush] Test error:", err)
      throw err
    }
  }, [pushSubscription])

  return {
    settings,
    updateSettings,
    permissionState,
    requestPermission,
    pushSubscription,
    isSubscribing,
    sendTestPush,
  }
}

export function MarketAlertMonitor() {
  const { t } = useLocale()
  const quantQuery = useQuantAnalysis()
  const { pushSubscription } = useMarketAlerts()
  const prevRegimeRef = useRef<string | null>(null)
  const prevRsiRef = useRef<number | null>(null)

  useEffect(() => {
    const data = quantQuery.data
    if (!data?.analysis) return

    const settings = getSettings()
    if (!settings.enabled) return
    if (!("Notification" in window) || Notification.permission !== "granted") return
    if (!canAlert()) return

    const analysis = data.analysis
    const alerts: string[] = []

    // 1. High volatility
    if (
      settings.volatilityHigh &&
      analysis.indicators.volatilityPercentile >= settings.volatilityThreshold
    ) {
      alerts.push(
        `📊 ${t("notify.volatility")}: ${analysis.indicators.volatilityPercentile.toFixed(0)}%`
      )
    }

    // 2. RSI extremes
    if (settings.rsiExtreme) {
      const rsi = analysis.indicators.rsi14
      const prev = prevRsiRef.current

      if (prev !== null) {
        if ((rsi >= 70 && prev < 70) || (rsi <= 30 && prev > 30)) {
          alerts.push(
            `📈 ${t("notify.rsiExtreme")}: RSI = ${rsi.toFixed(1)}`
          )
        }
      }
      prevRsiRef.current = rsi
    }

    // 3. Regime change
    if (settings.regimeChange) {
      const regime = analysis.regime.type
      if (prevRegimeRef.current && prevRegimeRef.current !== regime) {
        alerts.push(
          `🔄 ${t("notify.regimeChange")}: ${prevRegimeRef.current} → ${regime}`
        )
      }
      prevRegimeRef.current = regime
    }

    // Fire notification (Prefer WebPush VAPID API via server if subscribed, else local Notification)
    if (alerts.length > 0) {
      markAlerted()

      if (pushSubscription) {
        fetch("/api/push/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscription: pushSubscription.toJSON(),
            payload: {
              title: t("notify.alertTitle"),
              body: alerts.join("\n"),
              tag: "market-alert",
            },
          }),
        }).catch((err) => console.error("[WebPush Monitor Error]:", err))
      } else {
        const notification = new Notification(t("notify.alertTitle"), {
          body: alerts.join("\n"),
          icon: "/icons/icon-192x192.png",
          badge: "/icons/icon-192x192.png",
          tag: "market-alert",
        })

        notification.onclick = () => {
          window.focus()
          notification.close()
        }
      }
    }
  }, [quantQuery.data, pushSubscription, t])

  return null
}
