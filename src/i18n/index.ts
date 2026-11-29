import { useMemo } from 'react'
import { de, type Dict } from './de'
import { en } from './en'
import { useStore } from '../store'

export type { Dict }
export type TKey = keyof Dict

const dicts: Record<string, Dict> = { de, en }

export type TFunc = (key: TKey, vars?: Record<string, string | number>) => string

export function makeT(lang: string): TFunc {
  const dict = dicts[lang] ?? de
  return (key, vars) => {
    let s: string = dict[key] ?? de[key] ?? String(key)
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replaceAll(`{${k}}`, String(v))
      }
    }
    return s
  }
}

/** Translation hook bound to the store's language. */
export function useT(): { t: TFunc; lang: string } {
  const lang = useStore((s) => s.lang)
  const t = useMemo(() => makeT(lang), [lang])
  return { t, lang }
}
