import { t } from '@/i18n'
import { ArrowDownLeft, ArrowUpRight, Clock, HandCoins, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useActions } from '@/context/actions'
import { cn } from '@/lib/utils'
import { ENTRY_LABEL, formatDate, isReceivableSide } from '@/utils/format'
import type { EntryType, LedgerEntry } from '@/types'
import { Badge } from './ui/primitives'
import { Money, StatusBadge } from './shared'

const ENTRY_ICON: Record<EntryType, typeof ArrowUpRight> = {
  LENT: ArrowUpRight,
  BORROWED: ArrowDownLeft,
  REPAYMENT_RECEIVED: HandCoins,
  REPAYMENT_RETURNED: Undo2,
}

export function EntryIcon({ type }: { type: EntryType }) {
  const Icon = ENTRY_ICON[type]
  // LENT & REPAYMENT_RETURNED = Money given (Amber)
  // BORROWED & REPAYMENT_RECEIVED = Money received (Emerald)
  const isGiven = type === 'LENT' || type === 'REPAYMENT_RETURNED'
  return (
    <span
      aria-hidden
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
        isGiven ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success',
      )}
    >
      <Icon className="h-4 w-4" />
    </span>
  )
}

export function EntryTypeBadge({ type }: { type: EntryType }) {
  const isGiven = type === 'LENT' || type === 'REPAYMENT_RETURNED'
  return <Badge tone={isGiven ? 'warning' : 'success'}>{t(ENTRY_LABEL[type])}</Badge>
}

/** One compact activity row: used on the dashboard and on person profiles. */
export function EntryRow({ e, showPerson = true }: { e: LedgerEntry; showPerson?: boolean }) {
  const isLoan = e.entry_type === 'LENT' || e.entry_type === 'BORROWED'
  const { openTransaction } = useActions()
  return (
    <li className="group relative flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-surface/70">
      {/* The whole row opens the transaction; the person link stays its own target above it. */}
      <button
        type="button"
        onClick={() => openTransaction(e.transaction_id)}
        aria-label={showPerson ? t('Open {type} details for {name}', { type: t(ENTRY_LABEL[e.entry_type]).toLowerCase(), name: e.person_name }) : t('Open {type} details', { type: t(ENTRY_LABEL[e.entry_type]).toLowerCase() })}
        className="absolute inset-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      />
      <EntryIcon type={e.entry_type} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {showPerson ? (
            <Link to={`/people/${e.person_id}`} className="relative z-10 truncate text-sm font-semibold text-foreground hover:underline underline-offset-2 transition-colors">
              {e.person_name}
            </Link>
          ) : (
            <span className="text-sm font-semibold text-foreground">{t(ENTRY_LABEL[e.entry_type])}</span>
          )}
          {showPerson && <EntryTypeBadge type={e.entry_type} />}
          {isLoan && <StatusBadge status={e.status} />}
          {e.is_overdue && (
            <Badge tone="danger">
              <Clock className="h-3 w-3" /> {t('Overdue')}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {formatDate(e.entry_date)}{e.description ? ` · ${e.description}` : ''}
        </p>
      </div>
      <Money
        value={e.amount}
        tone={isReceivableSide(e.entry_type) ? 'receivable' : 'payable'}
        className="shrink-0 whitespace-nowrap text-[15px] font-semibold"
      />
    </li>
  )
}
