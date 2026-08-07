import type { Locale, Translations } from "./types"
import { vi } from "./vi"
import { zh } from "./zh"

export type { Locale, Translations }
export type TranslationKey = keyof Translations

const dictionaries: Record<Locale, Translations> = {
  vi,
  "zh-CN": zh,
}

export function getTranslation(locale: Locale): Translations {
  return dictionaries[locale] ?? dictionaries.vi
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  replacements?: Record<string, string | number>
): string {
  let text = dictionaries[locale]?.[key] ?? dictionaries.vi[key] ?? key

  if (replacements) {
    for (const [placeholder, value] of Object.entries(replacements)) {
      text = text.replace(`{{${placeholder}}}`, String(value))
    }
  }

  return text
}

const LOCALE_STORAGE_KEY = "quant-m15-locale"

export function getSavedLocale(): Locale {
  if (typeof window === "undefined") return "vi"
  const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
  if (saved === "vi" || saved === "zh-CN") return saved
  return "vi"
}

export function saveLocale(locale: Locale): void {
  if (typeof window === "undefined") return
  localStorage.setItem(LOCALE_STORAGE_KEY, locale)
}

export const SUPPORTED_LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { code: "zh-CN", label: "中文", flag: "🇨🇳" },
]
