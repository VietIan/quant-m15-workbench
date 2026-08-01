/**
 * Journal localStorage storage.
 * Lưu lịch sử giao dịch XM thực tế do người dùng nhập thủ công.
 * Không liên quan đến backtest mô phỏng.
 */
import { z } from "zod"

export const JOURNAL_VERSION = 1
export const JOURNAL_STORAGE_KEY = "xm-journal-v1"

export const journalTradeSchema = z.object({
  id: z.string().min(1),
  datetime: z.string().min(1), // ISO string
  side: z.enum(["buy", "sell"]),
  plannedEntry: z.number().nullable(),
  actualEntry: z.number().nullable(),
  stopLoss: z.number().nullable(),
  target: z.number().nullable(),
  exitPrice: z.number().nullable(),
  volume: z.number().positive().nullable(),
  resultMoney: z.number().nullable(),
  resultR: z.number().nullable(),
  outcome: z.enum(["win", "loss", "breakeven", "pending"]).nullable(),
  setupVersion: z.string().nullable(),
  screenshotUrl: z.string().nullable(),
  note: z.string().max(2000),
  emotion: z.string().max(100).nullable(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
})

export type JournalTrade = z.infer<typeof journalTradeSchema>

const journalStorageSchema = z.object({
  version: z.literal(JOURNAL_VERSION),
  trades: z.array(journalTradeSchema),
})

function generateId(): string {
  return `j-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function loadJournal(): JournalTrade[] {
  if (typeof window === "undefined") return []

  try {
    const raw = localStorage.getItem(JOURNAL_STORAGE_KEY)

    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    const result = journalStorageSchema.safeParse(parsed)

    if (!result.success) {
      console.warn("[Journal] Schema không hợp lệ, trả [].")
      return []
    }

    return result.data.trades
  } catch (error) {
    console.warn("[Journal] Lỗi đọc localStorage:", error)
    return []
  }
}

function saveTrades(trades: JournalTrade[]): void {
  localStorage.setItem(
    JOURNAL_STORAGE_KEY,
    JSON.stringify({ version: JOURNAL_VERSION, trades })
  )
}

export function addJournalTrade(
  input: Omit<JournalTrade, "id" | "createdAt" | "updatedAt">
): JournalTrade {
  const trades = loadJournal()
  const now = new Date().toISOString()

  const trade: JournalTrade = {
    ...input,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  }

  trades.push(trade)
  saveTrades(trades)

  return trade
}

export function updateJournalTrade(
  id: string,
  updates: Partial<Omit<JournalTrade, "id" | "createdAt">>
): JournalTrade | null {
  const trades = loadJournal()
  const index = trades.findIndex((t) => t.id === id)

  if (index === -1) return null

  const updated: JournalTrade = {
    ...trades[index]!,
    ...updates,
    id,
    createdAt: trades[index]!.createdAt,
    updatedAt: new Date().toISOString(),
  }

  trades[index] = updated
  saveTrades(trades)

  return updated
}

export function deleteJournalTrade(id: string): boolean {
  const trades = loadJournal()
  const filtered = trades.filter((t) => t.id !== id)

  if (filtered.length === trades.length) return false

  saveTrades(filtered)
  return true
}

export function exportJournalJson(trades: JournalTrade[]): string {
  return JSON.stringify(
    { version: JOURNAL_VERSION, exportedAt: new Date().toISOString(), trades },
    null,
    2
  )
}

export function exportJournalCsv(trades: JournalTrade[]): string {
  const headers = [
    "id",
    "datetime",
    "side",
    "plannedEntry",
    "actualEntry",
    "stopLoss",
    "target",
    "exitPrice",
    "volume",
    "resultMoney",
    "resultR",
    "outcome",
    "setupVersion",
    "note",
    "emotion",
    "createdAt",
  ].join(",")

  const rows = trades.map((t) =>
    [
      t.id,
      t.datetime,
      t.side,
      t.plannedEntry ?? "",
      t.actualEntry ?? "",
      t.stopLoss ?? "",
      t.target ?? "",
      t.exitPrice ?? "",
      t.volume ?? "",
      t.resultMoney ?? "",
      t.resultR ?? "",
      t.outcome ?? "",
      t.setupVersion ?? "",
      JSON.stringify(t.note ?? ""),
      t.emotion ?? "",
      t.createdAt,
    ].join(",")
  )

  return [headers, ...rows].join("\n")
}

export function importJournalJson(raw: string): {
  trades: JournalTrade[]
  error?: string
} {
  try {
    const parsed: unknown = JSON.parse(raw)
    const result = journalStorageSchema.safeParse(parsed)

    if (!result.success) {
      return {
        trades: [],
        error: "File JSON không đúng định dạng journal.",
      }
    }

    return { trades: result.data.trades }
  } catch {
    return {
      trades: [],
      error: "File không phải JSON hợp lệ.",
    }
  }
}

export type JournalStats = {
  totalTrades: number
  wins: number
  losses: number
  winRate: number | null
  averageR: number | null
  totalR: number
  maxDrawdownR: number
}

export function computeJournalStats(
  trades: JournalTrade[]
): JournalStats {
  const filled = trades.filter(
    (t) => t.outcome !== null && t.outcome !== "pending"
  )

  const wins = filled.filter((t) => t.outcome === "win").length
  const losses = filled.filter((t) => t.outcome === "loss").length

  const rValues = filled
    .filter((t) => t.resultR !== null)
    .map((t) => t.resultR!)

  const totalR = rValues.reduce((a, b) => a + b, 0)

  const winRate =
    filled.length > 0 ? wins / filled.length : null

  const averageR =
    rValues.length > 0 ? totalR / rValues.length : null

  // Max drawdown tính trên chuỗi kết quả R
  let maxDrawdownR = 0
  let currentDrawdown = 0

  for (const r of rValues) {
    if (r < 0) {
      currentDrawdown += Math.abs(r)
      maxDrawdownR = Math.max(maxDrawdownR, currentDrawdown)
    } else {
      currentDrawdown = 0
    }
  }

  return {
    totalTrades: filled.length,
    wins,
    losses,
    winRate,
    averageR,
    totalR,
    maxDrawdownR,
  }
}
