import { NextResponse } from "next/server"

import { buildQuantDecision } from "@/lib/quant/decision"
import { analyzeXauUsdM15 } from "@/lib/quant/engine"
import { isXmGoldM15BarTradable } from "@/lib/market-data/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type { MarketBar } from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from("market_bars")
      .select(
        `
          bar_time,
          open_price,
          high_price,
          low_price,
          close_price
        `
      )
      .eq("provider", "twelve-data")
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")
      .eq("is_closed", true)
      .eq("is_tradable_session", true)
      .neq("quality_status", "fail")
      .order("bar_time", {
        ascending: false,
      })
      .limit(1000)

    if (error) {
      throw new Error(error.message)
    }

    const bars: MarketBar[] = data
      .map((row) => ({
        time: row.bar_time,
        open: Number(row.open_price),
        high: Number(row.high_price),
        low: Number(row.low_price),
        close: Number(row.close_price),
      }))
      .reverse()

    const marketOpen =
      isXmGoldM15BarTradable(new Date())

    const analysis = analyzeXauUsdM15(
      bars,
      marketOpen
    )

    const decision = buildQuantDecision(
      analysis,
      marketOpen
    )

    return NextResponse.json({
      success: true,
      marketOpen,
      dataSource: "supabase",
      analysis,
      decision,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Lõi Quant gặp lỗi.",
      },
      { status: 500 }
    )
  }
}