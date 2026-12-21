import { useId } from 'react'
import { useTheme } from '@/context/theme'
import { cn } from '@/lib/utils'
import { t } from '@/i18n'

/**
 * Sun ⇄ moon glyph. Going dark, the rays retract and spin away while a shadow disc
 * slides over the sun to carve a crescent; going light, the reverse.
 */
export function SunMoonIcon({ dark, className }: { dark: boolean; className?: string }) {
  const mask = useId()
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('sunmoon', dark && 'is-dark', className)}>
      <mask id={mask}>
        <rect width="24" height="24" fill="white" />
        <circle className="sunmoon-cut" cx="24" cy="2" r="7" fill="black" />
      </mask>
      <circle className="sunmoon-core" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${mask})`} />
      <g className="sunmoon-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M4.6 19.4L6 18M18 6l1.4-1.4" />
      </g>
    </svg>
  )
}

/**
 * The theme switch. The new theme spreads out from this button as a circle
 * (see `context/theme.tsx`); the choice is saved and survives reloads.
 */
export function ThemeToggle({ className, variant = 'ghost' }: { className?: string; variant?: 'ghost' | 'solid' }) {
  const { resolved, toggle } = useTheme()
  const dark = resolved === 'dark'
  return (
    <button
      type="button"
      onClick={(e) => toggle(e.currentTarget)}
      aria-label={dark ? t('Switch to light theme') : t('Switch to dark theme')}
      title={dark ? t('Light mode') : t('Dark mode')}
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        variant === 'solid'
          ? 'h-10 w-10 rounded-full bg-foreground text-background hover:opacity-90 focus-visible:ring-offset-2'
          : 'text-foreground hover:bg-background-secondary',
        className,
      )}>
      <SunMoonIcon dark={dark} className="h-[18px] w-[18px]" />
    </button>
  )
}
