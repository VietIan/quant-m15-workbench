"use client"

import { useState } from "react"
import { Bell, BellOff, BellRing, Send, CheckCircle2 } from "lucide-react"

import { useLocale } from "@/components/providers/locale-provider"
import { useMarketAlerts } from "@/components/pwa/market-alert-monitor"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

export function NotificationBell() {
  const { t } = useLocale()
  const {
    settings,
    updateSettings,
    permissionState,
    requestPermission,
    pushSubscription,
    isSubscribing,
    sendTestPush,
  } = useMarketAlerts()
  const [open, setOpen] = useState(false)
  const [isSendingTest, setIsSendingTest] = useState(false)

  const isGranted = permissionState === "granted"
  const isActive = isGranted && settings.enabled

  const handleTestPush = async (delayMs: number = 0) => {
    try {
      setIsSendingTest(true)
      if (delayMs > 0) {
        toast.info("Đã hẹn gửi sau 6s. Ngay bây giờ hãy ra Home Screen hoặc khóa máy!")
      }
      await sendTestPush(delayMs)
      if (delayMs === 0) {
        toast.success("Đã gửi VAPID Web Push!")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi gửi thông báo Web Push")
    } finally {
      setIsSendingTest(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* ── Bell Button (trên header) ── */}
      <button
        onClick={() => setOpen(true)}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-200 active:scale-95"
        aria-label={t("notify.settings")}
      >
        {isActive ? (
          <BellRing className="h-4 w-4 text-amber-300" />
        ) : (
          <Bell className="h-4 w-4" />
        )}

        {/* Dot indicator khi đang bật */}
        {isActive && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        )}
      </button>

      {/* ── Bottom Sheet Panel ── */}
      <SheetContent
        side="bottom"
        className="rounded-t-3xl border-white/10 bg-[#0a1019] pb-[env(safe-area-inset-bottom,16px)]"
      >
        <SheetHeader className="pb-2">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
          <SheetTitle className="flex items-center gap-2 text-base text-slate-100">
            <BellRing className="h-5 w-5 text-amber-300" />
            {t("notify.settings")} (Native VAPID Web Push)
          </SheetTitle>
          <SheetDescription>
            {t("notify.permissionDesc")}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-6 pb-6">
          {/* ── Chưa cấp quyền → nút xin quyền ── */}
          {!isGranted && (
            <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10">
                  <BellOff className="h-5 w-5 text-amber-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-amber-100">
                    {t("notify.permission")}
                  </p>
                  <p className="mt-0.5 text-xs text-amber-200/70">
                    {t("notify.permissionDesc")}
                  </p>
                </div>
              </div>
              <Button
                onClick={async () => {
                  await requestPermission()
                }}
                disabled={isSubscribing}
                className="mt-3 h-12 w-full gap-2 rounded-xl bg-amber-600 text-sm font-semibold hover:bg-amber-500 active:scale-[0.98]"
              >
                <Bell className="h-4 w-4" />
                {isSubscribing ? "Đang đăng ký VAPID..." : t("notify.permission")}
              </Button>
            </div>
          )}

          {/* ── Đã cấp quyền → toggle settings ── */}
          {isGranted && (
            <div className="space-y-3">
              {/* VAPID Subscription Status Badge */}
              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5 px-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" />
                  <span>Trạng thái VAPID Key:</span>
                </div>
                <Badge className="border border-teal-400/30 bg-teal-400/15 font-mono text-[10px] text-teal-300">
                  {pushSubscription ? "VAPID Subscribed" : "Browser Active"}
                </Badge>
              </div>

              {/* Master toggle */}
              <div className="flex items-center justify-between rounded-xl bg-white/[0.03] p-3">
                <div className="flex items-center gap-2.5">
                  {settings.enabled ? (
                    <BellRing className="h-4 w-4 text-teal-400" />
                  ) : (
                    <BellOff className="h-4 w-4 text-slate-500" />
                  )}
                  <span className="text-sm font-medium text-slate-200">
                    {settings.enabled ? t("notify.enable") : t("notify.disable")}
                  </span>
                </div>
                <Switch
                  checked={settings.enabled}
                  onCheckedChange={(enabled) => updateSettings({ enabled })}
                />
              </div>

              {settings.enabled && (
                <>
                  <div className="my-2 h-px bg-white/[0.04]" />

                  {/* Volatility */}
                  <div className="flex items-center justify-between rounded-xl p-3 transition-colors hover:bg-white/[0.02]">
                    <div>
                      <p className="text-sm text-slate-300">
                        📊 {t("notify.volatility")}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        ≥ {settings.volatilityThreshold}% percentile
                      </p>
                    </div>
                    <Switch
                      checked={settings.volatilityHigh}
                      onCheckedChange={(volatilityHigh) =>
                        updateSettings({ volatilityHigh })
                      }
                    />
                  </div>

                  {/* Regime change */}
                  <div className="flex items-center justify-between rounded-xl p-3 transition-colors hover:bg-white/[0.02]">
                    <div>
                      <p className="text-sm text-slate-300">
                        🔄 {t("notify.regimeChange")}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Uptrend ↔ Downtrend ↔ Range
                      </p>
                    </div>
                    <Switch
                      checked={settings.regimeChange}
                      onCheckedChange={(regimeChange) =>
                        updateSettings({ regimeChange })
                      }
                    />
                  </div>

                  {/* RSI Extreme */}
                  <div className="flex items-center justify-between rounded-xl p-3 transition-colors hover:bg-white/[0.02]">
                    <div>
                      <p className="text-sm text-slate-300">
                        📈 {t("notify.rsiExtreme")}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        RSI &gt; 70 or RSI &lt; 30
                      </p>
                    </div>
                    <Switch
                      checked={settings.rsiExtreme}
                      onCheckedChange={(rsiExtreme) =>
                        updateSettings({ rsiExtreme })
                      }
                    />
                  </div>

                  {/* Test Push Buttons */}
                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => handleTestPush(6000)}
                      disabled={isSendingTest}
                      className="h-11 w-full gap-2 rounded-xl border-amber-400/30 bg-amber-400/10 text-xs font-semibold text-amber-200 hover:bg-amber-400/20 active:scale-[0.98]"
                    >
                      <Send className="h-4 w-4 text-amber-300" />
                      {isSendingTest ? "Đang xử lý..." : t("notify.testPushDelay")}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleTestPush(0)}
                      disabled={isSendingTest}
                      className="h-9 w-full text-xs text-slate-400 hover:text-slate-200"
                    >
                      {t("notify.testPushInstant")}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
