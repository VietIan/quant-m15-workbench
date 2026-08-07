"use client"

import { useEffect } from "react"

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        console.log("[SW] Registered:", reg.scope)

        // Auto-update check every 60s
        setInterval(() => reg.update(), 60_000)
      })
      .catch((err) => {
        console.warn("[SW] Registration failed:", err)
      })
  }, [])

  return null
}
