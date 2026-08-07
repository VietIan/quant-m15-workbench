"use client"

import { useCallback, useEffect, useState } from "react"
import { Download, Share, X } from "lucide-react"

import { useLocale } from "@/components/providers/locale-provider"
import { Button } from "@/components/ui/button"

type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function InstallPrompt() {
  const { t } = useLocale()
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showBanner, setShowBanner] = useState(false)
  const [isIos, setIsIos] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // Check if already installed
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true

    setIsStandalone(standalone)

    if (standalone) return

    // Check if dismissed recently
    const dismissed = localStorage.getItem("quant-m15-install-dismissed")
    if (dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60_000) {
      return
    }

    // iOS detection
    const ua = navigator.userAgent.toLowerCase()
    const isIosDevice = /iphone|ipad|ipod/.test(ua) && !("standalone" in navigator && (navigator as unknown as { standalone?: boolean }).standalone)
    setIsIos(isIosDevice)

    if (isIosDevice) {
      // Show iOS guide after 3 seconds
      const timer = setTimeout(() => setShowBanner(true), 3000)
      return () => clearTimeout(timer)
    }

    // Android / Desktop: listen for beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowBanner(true)
    }

    window.addEventListener("beforeinstallprompt", handler)
    return () => window.removeEventListener("beforeinstallprompt", handler)
  }, [])

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === "accepted") {
      setShowBanner(false)
    }
    setDeferredPrompt(null)
  }, [deferredPrompt])

  const handleDismiss = useCallback(() => {
    setShowBanner(false)
    localStorage.setItem("quant-m15-install-dismissed", String(Date.now()))
  }, [])

  if (isStandalone || !showBanner) return null

  return (
    <div className="pwa-install-banner border border-white/10 bg-[#0a1019]/95 p-4 backdrop-blur-xl">
      <button
        onClick={handleDismiss}
        className="absolute right-3 top-3 rounded-lg p-1 text-slate-500 hover:text-slate-300"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
          <Download className="h-5 w-5 text-violet-300" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-slate-100">
            {t("install.title")}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">{t("install.desc")}</p>

          {isIos ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2">
              <Share className="h-4 w-4 shrink-0 text-blue-400" />
              <p className="text-xs text-slate-300">{t("install.iosGuide")}</p>
            </div>
          ) : (
            <Button
              onClick={handleInstall}
              className="mt-3 h-9 w-full gap-2 rounded-lg bg-violet-600 text-sm font-medium hover:bg-violet-500"
            >
              <Download className="h-3.5 w-3.5" />
              {t("install.button")}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
