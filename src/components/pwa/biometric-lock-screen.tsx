"use client"

import { useCallback, useEffect, useState } from "react"
import { Activity, Fingerprint, ScanFace, ShieldCheck } from "lucide-react"

import { useLocale } from "@/components/providers/locale-provider"
import { Button } from "@/components/ui/button"
import { useBiometricAuth } from "@/hooks/use-biometric-auth"

const IDLE_TIMEOUT = 5 * 60_000 // 5 minutes

export function BiometricLockScreen({
  children,
}: {
  children: React.ReactNode
}) {
  const { t } = useLocale()
  const bio = useBiometricAuth()

  const [showSetup, setShowSetup] = useState(false)
  const [unlocking, setUnlocking] = useState(false)
  const [lastActivity, setLastActivity] = useState(Date.now())

  // Track user activity for idle lock
  useEffect(() => {
    if (!bio.isEnabled) return

    const resetTimer = () => setLastActivity(Date.now())

    const events = ["touchstart", "mousedown", "keydown", "scroll"]
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }))

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer))
    }
  }, [bio.isEnabled])

  // Check for idle timeout → re-lock
  useEffect(() => {
    if (!bio.isEnabled || !bio.isAuthenticated) return

    const interval = setInterval(() => {
      if (Date.now() - lastActivity > IDLE_TIMEOUT) {
        // Lock the app (force re-auth on next interaction)
        window.location.reload()
      }
    }, 30_000)

    return () => clearInterval(interval)
  }, [bio.isEnabled, bio.isAuthenticated, lastActivity])

  // Show setup prompt on first visit if biometric is supported but not set up
  useEffect(() => {
    if (
      bio.isSupported &&
      !bio.isEnabled &&
      !bio.isRegistered &&
      !localStorage.getItem("quant-m15-biometric-dismissed")
    ) {
      const timer = setTimeout(() => setShowSetup(true), 2000)
      return () => clearTimeout(timer)
    }
  }, [bio.isSupported, bio.isEnabled, bio.isRegistered])

  const handleUnlock = useCallback(async () => {
    setUnlocking(true)
    await bio.authenticate()
    setUnlocking(false)
  }, [bio])

  const handleSetup = useCallback(async () => {
    setUnlocking(true)
    await bio.register()
    setShowSetup(false)
    setUnlocking(false)
  }, [bio])

  const handleDismissSetup = useCallback(() => {
    setShowSetup(false)
    localStorage.setItem("quant-m15-biometric-dismissed", "true")
  }, [])

  // ── Lock Screen ──
  if (bio.isEnabled && !bio.isAuthenticated) {
    return (
      <div className="pwa-lock-screen">
        <div className="flex flex-col items-center gap-8" style={{ animation: "fadeIn 0.5s ease" }}>
          {/* Logo */}
          <div
            className="flex h-24 w-24 items-center justify-center rounded-3xl border border-violet-400/20 bg-violet-500/10"
            style={{ animation: "pulse-glow 2s ease-in-out infinite" }}
          >
            <Activity className="h-10 w-10 text-violet-300" />
          </div>

          <div className="text-center">
            <h1 className="text-xl font-semibold text-slate-100">
              Quant M15
            </h1>
            <p className="mt-1 text-sm text-slate-500">{t("auth.locked")}</p>
          </div>

          {bio.error && (
            <p className="max-w-[280px] text-center text-xs text-rose-400">
              {bio.error}
            </p>
          )}

          <Button
            onClick={handleUnlock}
            disabled={unlocking}
            className="h-14 w-64 gap-3 rounded-2xl bg-violet-600 text-base font-medium hover:bg-violet-500"
          >
            {unlocking ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <ScanFace className="h-6 w-6" />
            )}
            {t("auth.unlockBiometric")}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      {children}

      {/* Setup prompt overlay */}
      {showSetup && (
        <div className="fixed inset-0 z-[99998] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
          <div
            className="mx-3 mb-3 w-full max-w-sm rounded-2xl border border-white/10 bg-[#0a1019] p-6 sm:mb-0"
            style={{ animation: "slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1)" }}
          >
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10">
                <Fingerprint className="h-8 w-8 text-violet-300" />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-slate-100">
                  {t("auth.setup")}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {t("auth.setupDesc")}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2">
                <Button
                  onClick={handleSetup}
                  disabled={unlocking}
                  className="h-12 w-full gap-2 rounded-xl bg-violet-600 font-medium hover:bg-violet-500"
                >
                  {unlocking ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {t("auth.setup")}
                </Button>

                <Button
                  variant="ghost"
                  onClick={handleDismissSetup}
                  className="h-10 w-full text-sm text-slate-500"
                >
                  {t("auth.skip")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
