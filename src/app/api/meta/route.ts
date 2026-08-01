import { NextResponse } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * API meta: trả thông tin build công khai.
 * Không chứa bất kỳ secret, API key hoặc env nhạy cảm nào.
 */
export async function GET() {
  return NextResponse.json({
    appName: "Bàn phân tích Quant M15",
    appVersion: "0.1.0",
    modelVersion: "quant-m15-v0.1",
    symbol: "XAU/USD",
    timeframe: "15min",
    // Build SHA: 7 ký tự đầu từ Vercel, "local" khi dev
    buildSha: process.env.NEXT_PUBLIC_BUILD_SHA ?? "local",
    buildEnv:
      process.env.NEXT_PUBLIC_BUILD_ENV ?? "development",
    // Không trả VERCEL_GIT_COMMIT_SHA đầy đủ, không trả secret
    timestamp: new Date().toISOString(),
  })
}
