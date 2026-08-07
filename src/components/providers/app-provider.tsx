"use client"

import { useState, type ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LocaleProvider } from "@/components/providers/locale-provider"
import { ServiceWorkerRegister } from "@/components/pwa/sw-register"
import { BiometricLockScreen } from "@/components/pwa/biometric-lock-screen"
import { MarketAlertMonitor } from "@/components/pwa/market-alert-monitor"
import { InstallPrompt } from "@/components/pwa/install-prompt"
import { OfflineIndicator } from "@/components/pwa/offline-indicator"

type AppProviderProps = {
  children: ReactNode
}

export function AppProvider({ children }: AppProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <TooltipProvider>
          <BiometricLockScreen>
            {children}

            {/* PWA utilities — render at root level */}
            <ServiceWorkerRegister />
            <MarketAlertMonitor />
            <InstallPrompt />
            <OfflineIndicator />
          </BiometricLockScreen>

          <Toaster
            position="top-right"
            richColors
            closeButton
          />
        </TooltipProvider>
      </LocaleProvider>
    </QueryClientProvider>
  )
}