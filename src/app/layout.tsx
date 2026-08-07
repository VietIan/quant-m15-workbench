import type { Metadata, Viewport } from "next"

import { AppProvider } from "@/components/providers/app-provider"

import "./globals.css"

export const metadata: Metadata = {
  title: "Quant M15 Workbench",
  description:
    "Hệ thống phân tích XAU/USD M15 và xây dựng kế hoạch lệnh chờ.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Quant M15",
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05080d",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <head>
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/icons/apple-touch-icon.png"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  )
}