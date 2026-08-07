"use client"

import { useEffect, useState } from "react"
import { WifiOff } from "lucide-react"

import { useLocale } from "@/components/providers/locale-provider"

export function OfflineIndicator() {
  const { t } = useLocale()
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    function verifyConnection() {
      if (typeof window === "undefined") return

      // If navigator says online, trust it immediately
      if (navigator.onLine) {
        setIsOffline(false)
        return
      }

      // If navigator says offline, do a quick ping to prevent iOS PWA false positives
      fetch("/api/meta", { method: "HEAD", cache: "no-store" })
        .then(() => {
          setIsOffline(false)
        })
        .catch(() => {
          setIsOffline(true)
        })
    }

    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => verifyConnection()

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    // Initial check on mount
    verifyConnection()

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div className="pwa-offline-bar show">
      <div className="flex items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5" />
        <span>{t("offline.message")}</span>
      </div>
    </div>
  )
}
