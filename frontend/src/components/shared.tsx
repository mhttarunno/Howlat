import { t } from '@/i18n'
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, RefreshCw, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/context/auth'
import { ApiError } from '@/services/api'
import { cn } from '@/lib/utils'
import { formatMoney, initials, isPositiveMoney, isZeroMoney, STATUS_LABEL } from '@/utils/format'
import type { Status } from '@/types'
import { Badge, Button, Card } from './ui/primitives'

/**
 * Renders a backend money string using the user's currency.
 * Financial color identity:
 * - receivable (money owed to me / positive): the green `success` token
 * - payable (money given / I owe): the amber `warning` token
 */
export function Money({ value, tone, sign, className, decimals }: {
  value: string; tone?: 'receivable' | 'payable' | 'auto' | 'none'; sign?: boolean; className?: string; decimals?: boolean
}) {
  const { user } = useAuth()
  const text = formatMoney(value, user?.currency ?? 'BDT', { sign, alwaysDecimals: decimals })
  const color =
    tone === 'receivable' ? 'text-success'
      : tone === 'payable' ? 'text-warning'
        : tone === 'auto' ? (isZeroMoney(value) ? 'text-foreground' : isPositiveMoney(value) ? 'text-success' : 'text-warning')
          : ''
  return <span className={cn('tabular whitespace-nowrap font-medium', color, className)}>{text}</span>
}

const motionAllowed = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches

/**
 * Eases a number from its previous value (0 on first show) to `target`.
 * Returns `target` unchanged when motion is reduced or unsupported.
 */
function useCountUp(target: number, ms = 900) {
  const [shown, setShown] = useState<number | null>(null)
  const from = useRef(0)
  useEffect(() => {
    if (!motionAllowed() || !Number.isFinite(target)) return
    const start = performance.now(), begin = from.current
    let raf = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / ms)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(t < 1 ? begin + (target - begin) * eased : null)
      if (t < 1) raf = requestAnimationFrame(tick)
    })
    from.current = target
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return shown ?? target
}

/** `Money` that counts up to its value: for headline figures, not table cells. */
export function AnimatedMoney({ value, ...rest }: Parameters<typeof Money>[0]) {
  const target = Number(value)
  const shown = useCountUp(target)
  return <Money value={shown === target ? value : shown.toFixed(2)} {...rest} />
}

export function StatusBadge({ status }: { status: Status }) {
  const tone = status === 'FULLY_PAID' ? 'success' : status === 'PARTIALLY_PAID' ? 'warning' : 'neutral'
  return <Badge tone={tone}>{t(STATUS_LABEL[status])}</Badge>
}

export function Avatar({ name, src, size = 36, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const [imgError, setImgError] = useState(false)
  useEffect(() => { setImgError(false) }, [src])

  if (src && !imgError) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          'inline-flex shrink-0 overflow-hidden rounded-full bg-surface select-none',
          className,
        )}
      >
        <img
          src={src}
          alt={name}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </span>
    )
  }

  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-avatar-bg font-semibold tracking-wide text-avatar-text select-none',
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}

/** Page intro: optional greeting line, title, one-line description and page actions. */
export function PageHeader({ title, subtitle, eyebrow, actions, className }: { title: string; subtitle?: string; eyebrow?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[13px] text-muted-foreground">{eyebrow}</p>}
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-card">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <p className="text-[15px] font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground leading-relaxed">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Shown instead of data when a request fails. Never substitutes fake numbers. */
export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const e = error instanceof ApiError ? error : null
  const offline = e?.isNetwork
  return (
    <div role="alert" className={cn('flex flex-col items-center text-center', compact ? 'px-4 py-6' : 'px-6 py-12')}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
        {offline ? <WifiOff className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
      </div>
      <p className="font-semibold text-foreground">{offline ? t('You\'re offline or the server is unreachable') : t('Could not load this data')}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{e?.message ?? t('Please try again.')}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" /> {t('Try again')}
        </Button>
      )}
    </div>
  )
}

export function Pagination({ page, pages, total, pageSize, onPage }: { page: number; pages: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-[13px] text-muted-foreground">
      <span className="tabular">{t('{from}–{to} of {total}', { from, to, total })}</span>
      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('Previous page')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="px-2.5 tabular font-medium text-foreground">{t('Page {page} / {pages}', { page, pages })}</span>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t('Next page')}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

export function Stat({ label, children, hint, className }: { label: string; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <Card className={cn('p-5', className)}>
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="display-num mt-2 text-[22px] text-foreground sm:text-[24px]">{children}</p>
      {hint && <p className="mt-1 text-xs text-text-muted">{hint}</p>}
    </Card>
  )
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-5 py-3.5">
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-surface" />
          <div className="flex-1 space-y-1.5">
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-surface" />
            <div className="h-3 w-1/4 animate-pulse rounded-full bg-surface" />
          </div>
          <div className="h-5 w-20 animate-pulse rounded-full bg-surface" />
        </div>
      ))}
    </div>
  )
}
