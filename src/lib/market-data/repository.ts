import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import type {
  MarketBar,
  MarketDataQualityReport,
} from "@/types/market"

type CreateIngestionRunInput = {
  provider: string
  symbol: string
  timeframe: string
}

type FinishIngestionRunInput = {
  runId: number
  status: "success" | "skipped" | "failed"
  qualityStatus?: MarketDataQualityReport["status"]
  requestedCount: number
  storedCount: number
  excludedCount: number
  errorMessage?: string
}

type UpsertMarketBarsInput = {
  provider: string
  symbol: string
  timeframe: string
  priceType: string
  executionVenue: string
  sourceReceivedAt: string
  qualityStatus: MarketDataQualityReport["status"]
  bars: MarketBar[]
}

function convertUtcTimeToIso(time: string): string {
  const normalized = time.includes("T")
    ? time
    : time.replace(" ", "T")

  const date = new Date(
    normalized.endsWith("Z") ? normalized : `${normalized}Z`
  )

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Thời gian nến không hợp lệ: ${time}`)
  }

  return date.toISOString()
}

export async function createIngestionRun({
  provider,
  symbol,
  timeframe,
}: CreateIngestionRunInput): Promise<number> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from("market_ingestion_runs")
    .insert({
      provider,
      symbol,
      timeframe,
      status: "running",
    })
    .select("id")
    .single()

  if (error) {
    throw new Error(
      `Không tạo được nhật ký collector: ${error.message}`
    )
  }

  return data.id
}

export async function finishIngestionRun({
  runId,
  status,
  qualityStatus,
  requestedCount,
  storedCount,
  excludedCount,
  errorMessage,
}: FinishIngestionRunInput): Promise<void> {
  const supabase = createAdminClient()

  const { error } = await supabase
    .from("market_ingestion_runs")
    .update({
      status,
      quality_status: qualityStatus ?? null,
      requested_count: requestedCount,
      stored_count: storedCount,
      excluded_count: excludedCount,
      error_message: errorMessage ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", runId)

  if (error) {
    throw new Error(
      `Không cập nhật được nhật ký collector: ${error.message}`
    )
  }
}

export async function upsertMarketBars({
  provider,
  symbol,
  timeframe,
  priceType,
  executionVenue,
  sourceReceivedAt,
  qualityStatus,
  bars,
}: UpsertMarketBarsInput): Promise<number> {
  if (bars.length === 0) {
    return 0
  }

  const supabase = createAdminClient()
  const ingestedAt = new Date().toISOString()

  const rows = bars.map((bar) => ({
    provider,
    symbol,
    timeframe,
    bar_time: convertUtcTimeToIso(bar.time),

    open_price: bar.open,
    high_price: bar.high,
    low_price: bar.low,
    close_price: bar.close,

    price_type: priceType,
    execution_venue: executionVenue,

    is_closed: true,
    is_tradable_session: true,

    quality_status: qualityStatus,
    source_received_at: sourceReceivedAt,
    ingested_at: ingestedAt,
  }))

  const { data, error } = await supabase
    .from("market_bars")
    .upsert(rows, {
      onConflict:
        "provider,symbol,timeframe,bar_time",
      ignoreDuplicates: false,
    })
    .select("id")

  if (error) {
    throw new Error(
      `Không lưu được nến thị trường: ${error.message}`
    )
  }

  return data?.length ?? 0
}
export async function upsertMarketBarsInBatches(
  input: UpsertMarketBarsInput,
  batchSize = 500
): Promise<number> {
  if (
    !Number.isInteger(batchSize) ||
    batchSize < 1 ||
    batchSize > 1000
  ) {
    throw new Error(
      "Kích thước mỗi lô phải từ 1 đến 1000."
    )
  }

  let totalStored = 0

  for (
    let index = 0;
    index < input.bars.length;
    index += batchSize
  ) {
    const batch = input.bars.slice(
      index,
      index + batchSize
    )

    const storedCount = await upsertMarketBars({
      ...input,
      bars: batch,
    })

    totalStored += storedCount
  }

  return totalStored
}