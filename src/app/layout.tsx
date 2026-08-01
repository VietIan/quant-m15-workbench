import type { Metadata } from "next"

import { AppProvider } from "@/components/providers/app-provider"

import "./globals.css"

export const metadata: Metadata = {
  title: "Bàn phân tích Quant M15",
  description:
    "Hệ thống phân tích XAU/USD M15 và xây dựng kế hoạch lệnh chờ.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  )
}