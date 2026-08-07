"use client"

import { useEffect, useState } from "react"
import { WifiOff } from "lucide-react"

import { useLocale } from "@/components/providers/locale-provider"

export function OfflineIndicator() {
  const { t } = useLocale()
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    // Check initial state
    setIsOffline(!navigator.onLine)

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  return (
    <div className={`pwa-offline-bar ${isOffline ? "show" : ""}`}>
      <div className="flex items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5" />
        <span>{t("offline.message")}</span>
      </div>
    </div>
  )
}
