// i18n runtime: German first, English second (Nutzerwunsch).
// Key-Parität wird vom Typ erzwungen (Dict) – wie in der App.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { de, type TKey } from './de'
import { en } from './en'

export type Lang = 'de' | 'en'
type Dict = typeof de

const dicts: Record<Lang, Dict> = { de, en }
const STORAGE_KEY = 'voyiant-site-lang'

interface LangContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: TKey, params?: Record<string, string | number>) => string
}

const LangContext = createContext<LangContextValue | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored === 'en' ? 'en' : 'de'
    } catch {
      return 'de'
    }
  })

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // storage unavailable (private mode) – language just resets next visit
    }
  }, [lang])

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      setLang: setLangState,
      t: (key, params) => {
        let text: string = dicts[lang][key] ?? dicts.de[key]
        if (params) {
          for (const [name, v] of Object.entries(params)) {
            text = text.replaceAll(`{${name}}`, String(v))
          }
        }
        return text
      },
    }),
    [lang],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useT(): LangContextValue {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useT outside LangProvider')
  return ctx
}
