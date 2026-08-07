"use client"

import { useLocale } from "@/components/providers/locale-provider"
import { SUPPORTED_LOCALES } from "@/lib/i18n"

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale()

  const current = SUPPORTED_LOCALES.find((l) => l.code === locale)
  const next = SUPPORTED_LOCALES.find((l) => l.code !== locale)

  if (!current || !next) return null

  return (
    <button
      onClick={() => setLocale(next.code)}
      className="flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 text-xs text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-200 active:scale-95"
      aria-label={`Switch to ${next.label}`}
      title={`${current.flag} → ${next.flag}`}
    >
      <span className="text-sm">{current.flag}</span>
      <span className="hidden sm:inline">{current.label}</span>
    </button>
  )
}
