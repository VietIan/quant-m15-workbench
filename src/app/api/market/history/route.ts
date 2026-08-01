import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { createAdminClient } from "@/lib/supabase/admin"
import type { MarketBar } from "@/types/market"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const querySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .default(200),
})

export async function GET(request: NextRequest) {
  const query = querySchema.safeParse({
    limit:
      request.nextUrl.searchParams.get("limit") ??
      200,
  })

  if (!query.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Số lượng nến phải nằm trong khoảng 1–1000.",
      },
      { status: 400 }
    )
  }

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
          close_price,
          quality_status,
          source_received_at
        `
      )
      .eq("symbol", "XAU/USD")
      .eq("timeframe", "15min")
      .eq("is_closed", true)
      .eq("is_tradable_session", true)
      .neq("quality_status", "fail")
      .order("bar_time", {
        ascending: false,
      })
      .limit(query.data.limit)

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

    return NextResponse.json({
      success: true,
      source: "supabase",
      symbol: "XAU/USD",
      timeframe: "15min",
      count: bars.length,
      bars,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Không đọc được lịch sử thị trường.",
      },
      { status: 500 }
    )
  }
}