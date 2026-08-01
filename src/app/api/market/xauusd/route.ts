import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { fetchXauUsdBars } from "@/lib/market-data/providers/twelve-data"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const querySchema = z.object({
  outputsize: z.coerce
    .number()
    .int()
    .min(1)
    .max(500)
    .default(100),
})

export async function GET(request: NextRequest) {
  const query = querySchema.safeParse({
    outputsize: request.nextUrl.searchParams.get("outputsize") ?? 100,
  })

  if (!query.success) {
    return NextResponse.json(
      {
        success: false,
        message: "Số lượng nến phải nằm trong khoảng từ 1 đến 500.",
      },
      { status: 400 }
    )
  }

  try {
    const marketData = await fetchXauUsdBars({
      outputsize: query.data.outputsize,
    })

    return NextResponse.json(
      {
        success: true,
        data: marketData,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    )
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Không thể lấy dữ liệu XAU/USD."

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 502 }
    )
  }
}