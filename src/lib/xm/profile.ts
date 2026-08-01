/**
 * XM Profile — lưu trong localStorage, không gửi ra ngoài.
 * Schema version để migration an toàn khi nâng cấp.
 */
import { z } from "zod"

export const XM_PROFILE_VERSION = 1
export const XM_PROFILE_STORAGE_KEY = "xm-profile-v1"

// Giá trị mặc định an toàn — người dùng phải xác nhận từ MT5
export const XM_PROFILE_DEFAULTS = {
  accountType: "standard" as const,
  accountCurrency: "USD",
  defaultBalance: 1000,
  defaultRiskPercent: 1,
  contractSize: 100, // XAUUSD tại XM: 100 oz/lot
  tickSize: 0.01,
  tickValue: 1.0,
  volumeMin: 0.01,
  volumeMax: 50.0,
  volumeStep: 0.01,
  estimatedSpreadPoints: 30, // points
  estimatedSlippagePoints: 5,
  commission: 0,
  displayTimezone: "Asia/Ho_Chi_Minh",
  usualVolume: 0.1,
}

export const xmProfileSchema = z.object({
  version: z.literal(XM_PROFILE_VERSION),
  accountType: z.enum(["micro", "standard"]),
  accountCurrency: z
    .string()
    .min(3)
    .max(3)
    .toUpperCase(),
  defaultBalance: z.number().positive(),
  defaultRiskPercent: z.number().min(0.1).max(10),
  // Contract size: số oz mỗi lot
  contractSize: z.number().positive(),
  tickSize: z.number().positive(),
  tickValue: z.number().nonnegative(),
  volumeMin: z.number().positive(),
  volumeMax: z.number().positive(),
  volumeStep: z.number().positive(),
  // Ước tính, không phải thực tế XM
  estimatedSpreadPoints: z.number().nonnegative(),
  estimatedSlippagePoints: z.number().nonnegative(),
  commission: z.number().nonnegative(),
  displayTimezone: z.string().min(1),
  usualVolume: z.number().nonnegative(),
})

export type XmProfile = z.infer<typeof xmProfileSchema>

export function defaultXmProfile(): XmProfile {
  return {
    version: XM_PROFILE_VERSION,
    ...XM_PROFILE_DEFAULTS,
  }
}

export function loadXmProfile(): XmProfile {
  if (typeof window === "undefined") {
    return defaultXmProfile()
  }

  try {
    const raw = localStorage.getItem(XM_PROFILE_STORAGE_KEY)

    if (!raw) {
      return defaultXmProfile()
    }

    const parsed: unknown = JSON.parse(raw)
    const result = xmProfileSchema.safeParse(parsed)

    if (!result.success) {
      console.warn(
        "[XmProfile] Schema không hợp lệ, dùng default.",
        result.error.issues
      )
      return defaultXmProfile()
    }

    return result.data
  } catch (error) {
    console.warn("[XmProfile] Lỗi đọc localStorage:", error)
    return defaultXmProfile()
  }
}

export function saveXmProfile(profile: XmProfile): void {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem(
      XM_PROFILE_STORAGE_KEY,
      JSON.stringify(profile)
    )
  } catch (error) {
    console.error("[XmProfile] Không lưu được profile:", error)
    throw error
  }
}

export function resetXmProfile(): void {
  if (typeof window === "undefined") return

  localStorage.removeItem(XM_PROFILE_STORAGE_KEY)
}
