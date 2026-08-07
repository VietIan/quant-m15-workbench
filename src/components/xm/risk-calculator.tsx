"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Decimal from "decimal.js"
import {
  AlertTriangle,
  Calculator,
  Info,
  Settings,
} from "lucide-react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useLocale } from "@/components/providers/locale-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  type XmProfile,
  loadXmProfile,
  saveXmProfile,
  resetXmProfile,
  defaultXmProfile,
} from "@/lib/xm/profile"
import { cn } from "@/lib/utils"

// ============================================================
// Risk Calculator Form Schema
// ============================================================

const calcSchema = z
  .object({
    balance: z.coerce.number().positive("Số dư phải dương"),
    riskPercent: z.coerce.number().min(0.01).max(10),
    entry: z.coerce.number().positive("Giá vào phải dương"),
    stopLoss: z.coerce.number().positive("SL phải dương"),
    side: z.enum(["buy", "sell"]),
  })
  .refine(
    (data) => {
      if (data.side === "buy") return data.stopLoss < data.entry
      return data.stopLoss > data.entry
    },
    {
      message: "SL phải nằm đúng phía so với giá vào.",
      path: ["stopLoss"],
    }
  )
  .refine((data) => data.entry !== data.stopLoss, {
    message: "Giá vào và SL không được bằng nhau.",
    path: ["stopLoss"],
  })

type CalcFormValues = z.infer<typeof calcSchema>

type CalcResult = {
  riskMoney: number
  stopDistance: number
  lossPerLot: number
  rawVolume: number
  finalVolume: number
  estimatedLoss: number
  actualRiskPercent: number
  warning: string | null
}

function computeVolume(
  values: CalcFormValues,
  profile: XmProfile
): CalcResult | { error: string } {
  const { balance, riskPercent, entry, stopLoss, side } = values
  const {
    contractSize,
    volumeMin,
    volumeMax,
    volumeStep,
    estimatedSpreadPoints,
    estimatedSlippagePoints,
    accountCurrency,
  } = profile

  if (!contractSize || contractSize <= 0) {
    return {
      error: "Thiếu contract size. Vui lòng cập nhật hồ sơ XM.",
    }
  }

  if (!volumeStep || volumeStep <= 0) {
    return {
      error: "Thiếu volume step. Vui lòng cập nhật hồ sơ XM.",
    }
  }

  if (accountCurrency !== "USD") {
    return {
      error: `Tài khoản ${accountCurrency} cần tỷ giá chuyển đổi sang USD. Tính năng này chỉ hỗ trợ tài khoản USD.`,
    }
  }

  const d = {
    balance: new Decimal(balance),
    riskPercent: new Decimal(riskPercent),
    entry: new Decimal(entry),
    stopLoss: new Decimal(stopLoss),
    contractSize: new Decimal(contractSize),
    volumeMin: new Decimal(volumeMin),
    volumeMax: new Decimal(volumeMax),
    volumeStep: new Decimal(volumeStep),
    spreadPoints: new Decimal(estimatedSpreadPoints),
    slippagePoints: new Decimal(estimatedSlippagePoints),
  }

  const riskMoney = d.balance.mul(d.riskPercent).div(100)
  const stopDistance = d.entry.minus(d.stopLoss).abs()

  if (stopDistance.isZero()) {
    return { error: "Khoảng cách stop là 0." }
  }

  const lossPerLot = stopDistance.mul(d.contractSize)

  const costPerLot = d.spreadPoints
    .plus(d.slippagePoints)
    .mul(0.01)
    .mul(d.contractSize)

  const estimatedLossPerLot = lossPerLot.plus(costPerLot)

  if (estimatedLossPerLot.isZero()) {
    return { error: "Lỗ ước tính mỗi lot là 0." }
  }

  const rawVolume = riskMoney.div(estimatedLossPerLot)

  // Làm tròn XUỐNG theo volume step
  const stepsDown = rawVolume.div(d.volumeStep).floor()
  let finalVolume = stepsDown.mul(d.volumeStep)

  if (finalVolume.lt(d.volumeMin)) finalVolume = d.volumeMin
  if (finalVolume.gt(d.volumeMax)) finalVolume = d.volumeMax

  const estimatedLoss = finalVolume
    .mul(estimatedLossPerLot)
    .toNumber()

  const actualRiskPercent = new Decimal(estimatedLoss)
    .div(d.balance)
    .mul(100)
    .toNumber()

  let warning: string | null = null

  if (finalVolume.equals(d.volumeMin) && rawVolume.lt(d.volumeMin)) {
    warning = `Volume tính được (${rawVolume.toFixed(4)}) nhỏ hơn min (${volumeMin}). Đặt về min — risk thực tế cao hơn.`
  }

  if (finalVolume.equals(d.volumeMax) && rawVolume.gt(d.volumeMax)) {
    warning = `Volume tính được vượt max (${volumeMax}). Đặt về max.`
  }

  // Suppress unused variable warning
  void side

  return {
    riskMoney: riskMoney.toNumber(),
    stopDistance: stopDistance.toNumber(),
    lossPerLot: lossPerLot.toNumber(),
    rawVolume: rawVolume.toNumber(),
    finalVolume: finalVolume.toNumber(),
    estimatedLoss,
    actualRiskPercent,
    warning,
  }
}

// ============================================================
// Profile Section
// ============================================================

function ProfileSection({
  profile,
  onUpdate,
}: {
  profile: XmProfile
  onUpdate: (p: XmProfile) => void
}) {
  const [open, setOpen] = useState(false)
  const [localBalance, setLocalBalance] = useState(
    profile.defaultBalance.toString()
  )
  const [localRisk, setLocalRisk] = useState(
    profile.defaultRiskPercent.toString()
  )

  function handleSave() {
    const updated: XmProfile = {
      ...profile,
      defaultBalance:
        parseFloat(localBalance) || profile.defaultBalance,
      defaultRiskPercent:
        parseFloat(localRisk) || profile.defaultRiskPercent,
    }
    saveXmProfile(updated)
    onUpdate(updated)
    setOpen(false)
  }

  function handleReset() {
    resetXmProfile()
    const def = defaultXmProfile()
    onUpdate(def)
    setLocalBalance(def.defaultBalance.toString())
    setLocalRisk(def.defaultRiskPercent.toString())
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 text-left"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2">
          <Settings className="h-3.5 w-3.5 text-violet-300" />
          <span className="text-xs text-slate-300">
            Hồ sơ XM · {profile.accountType.toUpperCase()} ·{" "}
            {profile.accountCurrency}
          </span>
        </div>
        <span className="text-[10px] text-slate-500">
          {open ? "Ẩn" : "Sửa"}
        </span>
      </button>

      {open && (
        <div className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
          <div className="flex gap-2 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] p-3">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <p className="text-xs leading-5 text-slate-400">
              Lấy thông số từ MT5 → Symbol → XAUUSD → Specification.
              Không gửi hồ sơ này ra API ngoài.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Số dư mặc định
              </label>
              <input
                type="number"
                value={localBalance}
                onChange={(e) => setLocalBalance(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-white/[0.03] px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Risk % mặc định
              </label>
              <input
                type="number"
                step="0.1"
                value={localRisk}
                onChange={(e) => setLocalRisk(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-white/[0.03] px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-violet-500/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="text-slate-500">
              <span className="text-slate-400">Contract: </span>
              {profile.contractSize} oz/lot
            </div>
            <div className="text-slate-500">
              <span className="text-slate-400">Vol step: </span>
              {profile.volumeStep}
            </div>
            <div className="text-slate-500">
              <span className="text-slate-400">Min/Max: </span>
              {profile.volumeMin}/{profile.volumeMax}
            </div>
            <div className="text-slate-500">
              <span className="text-slate-400">Spread est.: </span>
              {profile.estimatedSpreadPoints} pts
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              className="h-8 flex-1 text-xs"
              onClick={handleSave}
            >
              Lưu
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-slate-500"
              onClick={handleReset}
            >
              Reset
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// Main Risk Calculator
// ============================================================

export function RiskCalculator() {
  const { t } = useLocale()
  // Lazy initializer: đọc localStorage một lần khi mount, tránh useEffect
  const [profile, setProfile] = useState<XmProfile>(() =>
    typeof window !== "undefined" ? loadXmProfile() : defaultXmProfile()
  )
  const [calcResult, setCalcResult] = useState<
    CalcResult | { error: string } | null
  >(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(calcSchema),
    defaultValues: {
      balance: profile.defaultBalance,
      riskPercent: profile.defaultRiskPercent,
      entry: 0,
      stopLoss: 0,
      side: "buy",
    },
  })

  useEffect(() => {
    setValue("balance", profile.defaultBalance)
    setValue("riskPercent", profile.defaultRiskPercent)
  }, [profile, setValue])

  function onSubmit(values: CalcFormValues) {
    const result = computeVolume(values, profile)
    setCalcResult(result)
  }

  const inputClass =
    "w-full rounded-lg border border-white/[0.1] bg-white/[0.03] px-2 py-2 text-xs text-slate-200 outline-none focus:border-violet-500/50 h-9"

  return (
    <Card
      id="quan-tri-rui-ro"
      className="scroll-mt-28 border-white/[0.07] bg-[#0a1019]"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-violet-300" />
          <CardTitle className="text-sm font-medium">
            {t("risk.title")}
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <ProfileSection profile={profile} onUpdate={setProfile} />

        <div className="flex gap-2 rounded-xl border border-slate-400/10 bg-slate-400/[0.03] p-3">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
          <p className="text-xs leading-5 text-slate-500">
            Công cụ tính toán tham khảo. Không phải khuyến nghị giao
            dịch. Xác nhận thông số từ MT5 trước khi đặt lệnh thực.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Số dư (USD)
              </label>
              <Input
                type="number"
                step="0.01"
                className={cn("h-9 bg-white/[0.03] text-xs")}
                {...register("balance")}
              />
              {errors.balance && (
                <p className="mt-0.5 text-[10px] text-rose-400">
                  {errors.balance.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Risk %
              </label>
              <Input
                type="number"
                step="0.01"
                className={cn("h-9 bg-white/[0.03] text-xs")}
                {...register("riskPercent")}
              />
              {errors.riskPercent && (
                <p className="mt-0.5 text-[10px] text-rose-400">
                  {errors.riskPercent.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Hướng
              </label>
              <select
                className={inputClass}
                {...register("side")}
              >
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Entry
              </label>
              <Input
                type="number"
                step="0.01"
                className={cn("h-9 bg-white/[0.03] text-xs")}
                {...register("entry")}
              />
              {errors.entry && (
                <p className="mt-0.5 text-[10px] text-rose-400">
                  {errors.entry.message}
                </p>
              )}
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-[10px] uppercase text-slate-500">
                Stop Loss
              </label>
              <Input
                type="number"
                step="0.01"
                className={cn("h-9 bg-white/[0.03] text-xs")}
                {...register("stopLoss")}
              />
              {errors.stopLoss && (
                <p className="mt-0.5 text-[10px] text-rose-400">
                  {errors.stopLoss.message}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" className="h-11 w-full">
            <Calculator className="mr-2 h-4 w-4" />
            Tính volume
          </Button>
        </form>

        {/* Kết quả */}
        {calcResult && (
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            {"error" in calcResult ? (
              <div className="flex gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <p className="text-xs text-rose-300">
                  {calcResult.error}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Volume đề xuất
                  </span>
                  <span className="font-mono text-lg font-bold text-teal-300">
                    {calcResult.finalVolume.toFixed(2)} lot
                  </span>
                </div>

                <div className="divide-y divide-white/[0.04] text-[11px]">
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Risk tiền</span>
                    <span className="text-slate-200">
                      ${calcResult.riskMoney.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Khoảng cách SL</span>
                    <span className="text-slate-200">
                      {calcResult.stopDistance.toFixed(2)} USD
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Lỗ ước tính</span>
                    <span className="text-rose-300">
                      ${calcResult.estimatedLoss.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Risk thực tế</span>
                    <span
                      className={
                        calcResult.actualRiskPercent > 2
                          ? "text-amber-300"
                          : "text-slate-200"
                      }
                    >
                      {calcResult.actualRiskPercent.toFixed(2)}%
                    </span>
                  </div>
                  {profile.usualVolume > 0 && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">
                        Thường dùng
                      </span>
                      <span className="text-slate-400">
                        {profile.usualVolume} lot
                      </span>
                    </div>
                  )}
                </div>

                {calcResult.warning && (
                  <div className="flex gap-2 rounded-lg border border-amber-400/10 bg-amber-400/[0.04] p-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <p className="text-[10px] text-slate-300">
                      {calcResult.warning}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
