"use client"

import { useRef, useState } from "react"
import {
  BookOpen,
  Download,
  Plus,
  Trash2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useLocale } from "@/components/providers/locale-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  type JournalTrade,
  addJournalTrade,
  computeJournalStats,
  deleteJournalTrade,
  exportJournalCsv,
  exportJournalJson,
  importJournalJson,
  loadJournal,
} from "@/lib/journal/storage"
import { cn } from "@/lib/utils"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso))
}

function TradeRow({
  trade,
  onDelete,
}: {
  trade: JournalTrade
  onDelete: (id: string) => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                "border text-[10px]",
                trade.side === "buy"
                  ? "border-teal-400/20 bg-teal-400/10 text-teal-300"
                  : "border-rose-400/20 bg-rose-400/10 text-rose-300"
              )}
            >
              {trade.side === "buy" ? "BUY" : "SELL"}
            </Badge>

            {trade.outcome && (
              <Badge
                className={cn(
                  "border text-[10px]",
                  trade.outcome === "win"
                    ? "border-teal-400/20 bg-teal-400/10 text-teal-300"
                    : trade.outcome === "loss"
                      ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                      : "border-slate-400/20 bg-slate-400/10 text-slate-400"
                )}
              >
                {trade.outcome === "win"
                  ? "Thắng"
                  : trade.outcome === "loss"
                    ? "Thua"
                    : trade.outcome === "breakeven"
                      ? "Hòa"
                      : "Pending"}
              </Badge>
            )}

            <span className="text-slate-500">
              {formatDate(trade.datetime)}
            </span>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-400">
            {trade.actualEntry && (
              <span>Entry: {trade.actualEntry.toFixed(2)}</span>
            )}
            {trade.stopLoss && (
              <span>SL: {trade.stopLoss.toFixed(2)}</span>
            )}
            {trade.exitPrice && (
              <span>Exit: {trade.exitPrice.toFixed(2)}</span>
            )}
            {trade.volume && (
              <span>Vol: {trade.volume} lot</span>
            )}
            {trade.resultR !== null && (
              <span
                className={
                  trade.resultR > 0
                    ? "text-teal-300"
                    : "text-rose-300"
                }
              >
                {trade.resultR > 0 ? "+" : ""}
                {trade.resultR.toFixed(2)}R
              </span>
            )}
            {trade.resultMoney !== null && (
              <span
                className={
                  trade.resultMoney > 0
                    ? "text-teal-300"
                    : "text-rose-300"
                }
              >
                ${trade.resultMoney.toFixed(2)}
              </span>
            )}
          </div>

          {trade.note && (
            <p className="text-[10px] text-slate-500">{trade.note}</p>
          )}
        </div>

        <div className="shrink-0">
          {confirmDelete ? (
            <div className="flex gap-1">
              <button
                type="button"
                className="rounded px-2 py-1 text-[10px] text-rose-400 hover:bg-rose-400/10"
                onClick={() => {
                  onDelete(trade.id)
                  setConfirmDelete(false)
                }}
              >
                Xác nhận
              </button>
              <button
                type="button"
                className="rounded px-2 py-1 text-[10px] text-slate-500 hover:bg-white/[0.05]"
                onClick={() => setConfirmDelete(false)}
              >
                Huỷ
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="rounded p-1 text-slate-600 hover:bg-white/[0.05] hover:text-slate-400"
              onClick={() => setConfirmDelete(true)}
              aria-label="Xóa giao dịch"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Form thêm giao dịch mới — minimal
function AddTradeForm({
  onAdded,
}: {
  onAdded: () => void
}) {
  const [open, setOpen] = useState(false)
  const [side, setSide] = useState<"buy" | "sell">("buy")
  const [datetime, setDatetime] = useState("")
  const [actualEntry, setActualEntry] = useState("")
  const [stopLoss, setStopLoss] = useState("")
  const [exitPrice, setExitPrice] = useState("")
  const [volume, setVolume] = useState("")
  const [resultMoney, setResultMoney] = useState("")
  const [outcome, setOutcome] = useState<JournalTrade["outcome"]>("pending")
  const [note, setNote] = useState("")

  function handleAdd() {
    if (!datetime) {
      toast.error("Vui lòng chọn ngày giờ.")
      return
    }

    const entry = parseFloat(actualEntry) || null
    const sl = parseFloat(stopLoss) || null
    const exit = parseFloat(exitPrice) || null
    const vol = parseFloat(volume) || null
    const money = parseFloat(resultMoney) || null

    // Tính R nếu đủ dữ liệu
    let resultR: number | null = null

    if (entry && sl && exit) {
      const riskDist = Math.abs(entry - sl)

      if (riskDist > 0) {
        const pnl = side === "buy" ? exit - entry : entry - exit
        resultR = parseFloat((pnl / riskDist).toFixed(3))
      }
    }

    addJournalTrade({
      datetime,
      side,
      plannedEntry: null,
      actualEntry: entry,
      stopLoss: sl,
      target: null,
      exitPrice: exit,
      volume: vol,
      resultMoney: money,
      resultR,
      outcome,
      setupVersion: null,
      screenshotUrl: null,
      note: note.trim(),
      emotion: null,
    })

    onAdded()
    setOpen(false)
    // Reset form
    setDatetime("")
    setActualEntry("")
    setStopLoss("")
    setExitPrice("")
    setVolume("")
    setResultMoney("")
    setNote("")
    setOutcome("pending")
    toast.success("Đã thêm giao dịch XM thực tế.")
  }

  if (!open) {
    return (
      <Button
        variant="outline"
        className="h-10 w-full border-white/[0.1] text-xs"
        onClick={() => setOpen(true)}
      >
        <Plus className="mr-2 h-3.5 w-3.5" />
        Thêm giao dịch XM thực tế
      </Button>
    )
  }

  const inputClass =
    "w-full rounded-lg border border-white/[0.1] bg-white/[0.03] px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-violet-500/50"

  return (
    <div className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Ngày giờ *
          </label>
          <input
            type="datetime-local"
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Hướng
          </label>
          <select
            value={side}
            onChange={(e) => setSide(e.target.value as "buy" | "sell")}
            className={inputClass}
          >
            <option value="buy">BUY</option>
            <option value="sell">SELL</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Entry XM
          </label>
          <input
            type="number"
            step="0.01"
            value={actualEntry}
            onChange={(e) => setActualEntry(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Stop Loss
          </label>
          <input
            type="number"
            step="0.01"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Exit Price
          </label>
          <input
            type="number"
            step="0.01"
            value={exitPrice}
            onChange={(e) => setExitPrice(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Volume (lot)
          </label>
          <input
            type="number"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Kết quả ($)
          </label>
          <input
            type="number"
            step="0.01"
            value={resultMoney}
            onChange={(e) => setResultMoney(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[10px] uppercase text-slate-500">
            Kết quả
          </label>
          <select
            value={outcome ?? "pending"}
            onChange={(e) =>
              setOutcome(e.target.value as JournalTrade["outcome"])
            }
            className={inputClass}
          >
            <option value="pending">Pending</option>
            <option value="win">Thắng</option>
            <option value="loss">Thua</option>
            <option value="breakeven">Hòa</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[10px] uppercase text-slate-500">
          Ghi chú
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className={cn(inputClass, "resize-none")}
        />
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          className="h-8 flex-1 text-xs"
          onClick={handleAdd}
        >
          Thêm
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 text-xs"
          onClick={() => setOpen(false)}
        >
          Huỷ
        </Button>
      </div>
    </div>
  )
}

export function JournalPanel() {
  const { t } = useLocale()
  // Lazy initializer: đọc localStorage một lần khi mount
  const [trades, setTrades] = useState<JournalTrade[]>(() =>
    typeof window !== "undefined" ? loadJournal() : []
  )
  const [filter, setFilter] = useState<
    "all" | "buy" | "sell" | "win" | "loss"
  >("all")
  const importRef = useRef<HTMLInputElement>(null)

  function reload() {
    setTrades(loadJournal())
  }

  function handleDelete(id: string) {
    deleteJournalTrade(id)
    reload()
    toast.success("Đã xóa giao dịch.")
  }

  function handleExportJson() {
    const json = exportJournalJson(trades)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "journal-xm.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleExportCsv() {
    const csv = exportJournalCsv(trades)
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "journal-xm.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]

    if (!file) return

    const reader = new FileReader()

    reader.onload = (e) => {
      const raw = e.target?.result as string
      const { trades: imported, error } = importJournalJson(raw)

      if (error) {
        toast.error(error)
        return
      }

      // Merge: thêm trades chưa có
      const existing = loadJournal()
      const existingIds = new Set(existing.map((t) => t.id))
      const newTrades = imported.filter(
        (t) => !existingIds.has(t.id)
      )

      if (newTrades.length === 0) {
        toast.info("Không có giao dịch mới nào để import.")
        return
      }

      for (const trade of newTrades) {
        const tradeData = { ...trade }
        delete (tradeData as Record<string, unknown>).id
        delete (tradeData as Record<string, unknown>).createdAt
        delete (tradeData as Record<string, unknown>).updatedAt
        addJournalTrade(tradeData)
      }

      reload()
      toast.success(`Đã import ${newTrades.length} giao dịch.`)
    }

    reader.readAsText(file)
    event.target.value = ""
  }

  const filteredTrades = trades.filter((t) => {
    if (filter === "buy") return t.side === "buy"
    if (filter === "sell") return t.side === "sell"
    if (filter === "win") return t.outcome === "win"
    if (filter === "loss") return t.outcome === "loss"
    return true
  })

  const stats = computeJournalStats(trades)

  return (
    <Card
      id="nhat-ky"
      className="scroll-mt-28 border-white/[0.07] bg-[#0a1019]"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-violet-300" />
            <CardTitle className="text-sm font-medium">
              {t("journal.title")}
            </CardTitle>
          </div>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={handleExportJson}
              className="rounded-lg border border-white/[0.07] p-1.5 text-slate-500 hover:text-slate-300"
              aria-label="Xuất JSON"
              title="Xuất JSON"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="rounded-lg border border-white/[0.07] p-1.5 text-slate-500 hover:text-slate-300"
              aria-label="Import JSON"
              title="Import JSON"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>

            <input
              ref={importRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Disclaimer */}
        <div className="rounded-xl border border-violet-400/10 bg-violet-400/[0.04] px-3 py-2">
          <p className="text-[10px] text-slate-500">
            Kết quả XM thực tế · Lưu trong localStorage ·{" "}
            <strong className="text-slate-400">
              Không phải mô phỏng backtest
            </strong>
          </p>
        </div>

        {/* Thống kê */}
        {stats.totalTrades > 0 && (
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
              <p className="text-[10px] text-slate-500">Lệnh</p>
              <p className="mt-1 font-mono text-sm font-semibold">
                {stats.totalTrades}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
              <p className="text-[10px] text-slate-500">Win rate</p>
              <p
                className={cn(
                  "mt-1 font-mono text-sm font-semibold",
                  stats.winRate !== null && stats.winRate >= 0.5
                    ? "text-teal-300"
                    : "text-rose-300"
                )}
              >
                {stats.winRate !== null
                  ? `${(stats.winRate * 100).toFixed(0)}%`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
              <p className="text-[10px] text-slate-500">Avg R</p>
              <p
                className={cn(
                  "mt-1 font-mono text-sm font-semibold",
                  stats.averageR !== null && stats.averageR > 0
                    ? "text-teal-300"
                    : "text-rose-300"
                )}
              >
                {stats.averageR !== null
                  ? `${stats.averageR.toFixed(2)}R`
                  : "—"}
              </p>
            </div>
          </div>
        )}

        <AddTradeForm onAdded={reload} />

        {/* Filter */}
        {trades.length > 0 && (
          <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(
              [
                ["all", "Tất cả"],
                ["buy", "Buy"],
                ["sell", "Sell"],
                ["win", "Thắng"],
                ["loss", "Thua"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1 text-[10px] transition-colors",
                  filter === key
                    ? "border-violet-400/30 bg-violet-400/10 text-violet-200"
                    : "border-white/[0.07] text-slate-500 hover:text-slate-300"
                )}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              className="shrink-0 rounded-lg border border-white/[0.07] px-2.5 py-1 text-[10px] text-slate-500 hover:text-slate-300"
              onClick={handleExportCsv}
            >
              CSV
            </button>
          </div>
        )}

        {/* Trade list */}
        {filteredTrades.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-600">
            {trades.length === 0
              ? "Chưa có giao dịch nào. Thêm kết quả XM thực tế đầu tiên."
              : "Không có giao dịch phù hợp bộ lọc."}
          </p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto [scrollbar-width:thin]">
            {filteredTrades
              .slice()
              .reverse()
              .map((trade) => (
                <TradeRow
                  key={trade.id}
                  trade={trade}
                  onDelete={handleDelete}
                />
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
