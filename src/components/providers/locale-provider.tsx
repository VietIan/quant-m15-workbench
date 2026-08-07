"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

import {
  getSavedLocale,
  saveLocale,
  translate,
  type Locale,
  type TranslationKey,
} from "@/lib/i18n"

type LocaleContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: TranslationKey, replacements?: Record<string, string | number>) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("vi")

  // Hydrate from localStorage on mount
  useEffect(() => {
    setLocaleState(getSavedLocale())
  }, [])

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale)
    saveLocale(newLocale)

    // Update html lang attribute
    document.documentElement.lang = newLocale === "zh-CN" ? "zh-CN" : "vi"
  }, [])

  const t = useCallback(
    (key: TranslationKey, replacements?: Record<string, string | number>) =>
      translate(locale, key, replacements),
    [locale]
  )

  return (
    <LocaleContext value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext>
  )
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider")
  }
  return ctx
}
