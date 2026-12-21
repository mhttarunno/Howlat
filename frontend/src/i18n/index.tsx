/* eslint-disable react-refresh/only-export-components -- the provider and the plain t() helpers belong together */
/**
 * Interface language: English (default) or Bangla.
 *
 * Text is written in English in the components and wrapped in t('…'). The English string is the key;
 * src/i18n/bn.ts holds the Bangla for each one. A string without a Bangla entry falls back to English,
 * so a missing translation never shows a blank or a raw key.
 *
 * Switching language re-mounts the app below the provider, so every t() call, number and date is
 * re-rendered in the new language without threading the language through every component.
 */
import { Fragment, createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { bn } from './bn'

export type Lang = 'en' | 'bn'
const KEY = 'howlat.lang'

function readStored(): Lang {
  try {
    return localStorage.getItem(KEY) === 'bn' ? 'bn' : 'en'
  } catch {
    return 'en'
  }
}

let current: Lang = typeof window === 'undefined' ? 'en' : readStored()
if (typeof document !== 'undefined') document.documentElement.lang = current

export const getLang = (): Lang => current

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
/** Western digits → Bangla digits when the interface is in Bangla. Leaves everything else untouched. */
export function digits(s: string | number): string {
  const str = String(s)
  return current === 'bn' ? str.replace(/[0-9]/g, (d) => BN_DIGITS[+d]!) : str
}

/**
 * Translate an interface string. `{name}` placeholders are filled from `vars`;
 * numbers passed as vars are shown in Bangla digits in Bangla.
 */
export function t(text: string, vars?: Record<string, string | number>): string {
  const s = current === 'bn' ? (bn[text] ?? text) : text
  if (!vars) return s
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? (typeof vars[k] === 'number' ? digits(vars[k]) : String(vars[k])) : m))
}

/** Pick singular/plural English text by count, then translate (Bangla has one form for both). */
export function tn(count: number, one: string, many: string, vars: Record<string, string | number> = {}): string {
  return t(count === 1 ? one : many, { count, ...vars })
}

interface LangCtx { lang: Lang; setLang: (l: Lang, animate?: boolean) => void; toggle: () => void }
const Ctx = createContext<LangCtx | null>(null)

function apply(l: Lang) {
  current = l
  try { localStorage.setItem(KEY, l) } catch { /* private mode: still switch for this visit */ }
  document.documentElement.lang = l
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>(current)

  const setLang = useCallback((l: Lang, animate = true) => {
    if (l === current) return
    const commit = () => { apply(l); setState(l) }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
    if (!animate || reduce || !doc.startViewTransition) { commit(); return }
    // A short cross-fade between the two languages.
    document.documentElement.dataset.langSwitch = ''
    doc.startViewTransition(() => flushSync(commit)).finished.finally(() => { delete document.documentElement.dataset.langSwitch })
  }, [])

  const value = useMemo(() => ({ lang, setLang, toggle: () => setLang(current === 'bn' ? 'en' : 'bn') }), [lang, setLang])
  return <Ctx.Provider value={value}><Fragment key={lang}>{children}</Fragment></Ctx.Provider>
}

export function useLanguage(): LangCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>')
  return ctx
}
