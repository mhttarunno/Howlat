import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark' | 'system'
type Resolved = 'light' | 'dark'
/** Where a theme switch starts: the control that was used, or a viewport point. Defaults to the top-right corner. */
export type ThemeOrigin = Element | { x: number; y: number } | null | undefined

/** v2: the redesign defaults to light, so earlier forced-dark values are not carried over. */
const KEY = 'howlat.theme.v2'
const REVEAL_MS = 700

function read(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'dark' || v === 'system' || v === 'light' ? v : 'light'
  } catch { return 'light' }
}

const media = (q: string) => !!window.matchMedia?.(q).matches
const resolve = (t: Theme): Resolved => (t === 'dark' || (t === 'system' && media('(prefers-color-scheme: dark)')) ? 'dark' : 'light')
const current = (): Resolved => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

/** While a page holds a light lock (the landing page), the document stays light whatever the saved theme says. */
let lightLocks = 0

function apply(want: Resolved) {
  const r: Resolved = lightLocks > 0 ? 'light' : want
  const root = document.documentElement
  root.classList.toggle('dark', r === 'dark')
  root.classList.toggle('light', r === 'light')
  root.style.colorScheme = r
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', r === 'dark' ? '#070D0B' : '#EDF3F0')
}

function point(origin: ThemeOrigin) {
  if (origin && 'getBoundingClientRect' in origin) {
    const b = origin.getBoundingClientRect()
    if (b.width || b.height) return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
  } else if (origin && 'x' in origin) return origin
  return { x: window.innerWidth - 40, y: 32 }
}

/**
 * Switch the page's colours. When the colours actually change and the browser supports
 * view transitions, the new theme is revealed as a circle growing from `origin` over the
 * old one: darkness spreading when going dark, light spreading when going light.
 * Reduced-motion users and older browsers get an instant, flicker-free swap.
 */
function transition(next: Resolved, commit: () => void, origin: ThemeOrigin) {
  const animate =
    lightLocks === 0 &&
    next !== current() &&
    typeof document.startViewTransition === 'function' &&
    !media('(prefers-reduced-motion: reduce)')
  if (!animate) { apply(next); commit(); return }

  const { x, y } = point(origin)
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const root = document.documentElement
  root.dataset.themeSwitch = next
  const vt = document.startViewTransition(() => { apply(next); flushSync(commit) })
  vt.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: REVEAL_MS, easing: 'cubic-bezier(0.65, 0, 0.25, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  }).catch(() => { /* transition skipped: the theme is already applied */ })
  vt.finished.finally(() => { delete root.dataset.themeSwitch })
}

const Ctx = createContext<{
  theme: Theme
  resolved: Resolved
  setTheme: (t: Theme, origin?: ThemeOrigin) => void
  toggle: (origin?: ThemeOrigin) => void
} | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(read)
  const [resolved, setResolved] = useState<Resolved>(() => resolve(read()))

  // Keep following the OS while "system" is selected.
  useEffect(() => {
    if (theme !== 'system' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => { const next: Resolved = mq.matches ? 'dark' : 'light'; transition(next, () => setResolved(next), null) }
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [theme])

  const setTheme = useCallback((t: Theme, origin?: ThemeOrigin) => {
    try { localStorage.setItem(KEY, t) } catch { /* private mode: still switch for this visit */ }
    const next = resolve(t)
    transition(next, () => { setThemeState(t); setResolved(next) }, origin)
  }, [])

  const toggle = useCallback((origin?: ThemeOrigin) => {
    setTheme(current() === 'dark' ? 'light' : 'dark', origin)
  }, [setTheme])

  return <Ctx.Provider value={{ theme, resolved, setTheme, toggle }}>{children}</Ctx.Provider>
}

/**
 * Keep the page in light mode while the calling component is mounted, without touching the
 * saved preference; the user's own theme comes back as soon as it unmounts.
 */
// eslint-disable-next-line react-refresh/only-export-components -- a hook that belongs with the theme state it locks
export function useForceLightTheme() {
  useLayoutEffect(() => {
    lightLocks += 1
    apply('light')
    return () => {
      lightLocks -= 1
      if (lightLocks === 0) apply(resolve(read()))
    }
  }, [])
}

export function useTheme() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useTheme must be used inside ThemeProvider')
  return c
}
