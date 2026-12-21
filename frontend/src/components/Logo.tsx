import { useId } from 'react'
import { cn } from '@/lib/utils'

/* ───────── Howlat brand mark ─────────
   A split coin: one coin cut down the middle, its halves slid past each other.
   One half is what you lent, the other what you borrowed. The halves are
   identical under a 180° turn, because both sides of a loan are the same money.

   Everything is drawn on one 48×48 grid, so a single construction serves the
   16px favicon, the 36px navbar lockup and any print size without redrawing.
   Each half is stroked in its own fill colour with a round join, which softens
   the corners where the cut meets the rim.

   Keep these numbers in sync with public/favicon.svg, public/logo-mark.svg,
   public/logo-wordmark.svg, ../../assets/banner.svg and the Flutter port in
   mobile/lib/core/widgets/howlat_mark.dart.
*/

/** The split coin itself, inked in `currentColor` on the shared 48×48 grid. */
const GLYPH = (
  <g fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
    <path d="M22.1 9.2A11.3 11.3 0 0 0 22.1 31.8Z" />
    <path d="M25.9 16.2A11.3 11.3 0 0 1 25.9 38.8Z" />
  </g>
)

/** Tight box around the split coin, used by the frameless variant. */
const GLYPH_VIEWBOX = '6 6 36 36'

interface MarkProps {
  /** Rendered edge length in px. */
  size?: number
  /**
   * `tile` — white split coin on the emerald brand tile (primary, default).
   * `glyph` — frameless split coin in `currentColor`, for single-colour contexts.
   */
  variant?: 'tile' | 'glyph'
  /** Accessible name. Omit to render the mark as decorative. */
  title?: string
  className?: string
}

export function HowlatMark({ size = 36, variant = 'tile', title, className }: MarkProps) {
  const uid = useId()
  const labelled = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }

  if (variant === 'glyph') {
    return (
      <svg viewBox={GLYPH_VIEWBOX} width={size} height={size} className={className} {...labelled}>
        {GLYPH}
      </svg>
    )
  }

  const fill = `howlat-fill-${uid}`
  const sheen = `howlat-sheen-${uid}`
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      style={{ borderRadius: size * 0.28 }}
      className={className}
      {...labelled}
    >
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="0.45" stopColor="#059669" />
          <stop offset="1" stopColor="#064E3B" />
        </linearGradient>
        <radialGradient id={sheen} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse"
          gradientTransform="translate(9 4) rotate(58) scale(44)">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="13.4" fill={`url(#${fill})`} />
      <rect width="48" height="48" rx="13.4" fill={`url(#${sheen})`} />
      <g color="#FFFFFF">{GLYPH}</g>
      <rect x="0.8" y="0.8" width="46.4" height="46.4" rx="12.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.6" />
    </svg>
  )
}

interface LogoProps {
  /** Edge length of the mark in px; the wordmark scales with it. */
  size?: number
  /** Eyebrow under the wordmark. Pass `null` for the wordmark alone. */
  tagline?: string | null
  /** Extra classes for the tagline — used to hide it per breakpoint. */
  taglineClassName?: string
  /** Extra classes for the "Howlat" wordmark, e.g. to force a colour on dark panels. */
  wordClassName?: string
  className?: string
}

/** Full horizontal lockup: brand tile + "Howlat" wordmark (+ optional eyebrow). */
export function HowlatLogo({
  size = 36,
  tagline = 'Fintech Ledger',
  taglineClassName,
  wordClassName,
  className,
}: LogoProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <HowlatMark size={size} className="shrink-0 shadow-[0_4px_12px_-4px_rgba(5,150,105,0.55)]" />
      <span className="flex flex-col justify-center">
        <span
          className={cn('font-extrabold leading-none tracking-[-0.03em] text-foreground', wordClassName)}
          style={{ fontSize: size * 0.47 }}
        >
          Howlat
        </span>
        {tagline !== null && (
          <span className={cn('mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.13em] text-muted-foreground', taglineClassName)}>
            {tagline}
          </span>
        )}
      </span>
    </span>
  )
}
