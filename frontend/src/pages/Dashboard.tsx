import { digits, t, tn } from '@/i18n'
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpRight, BarChart3, CalendarClock, CheckCircle2, CircleDollarSign, Clock3,
  HandCoins, PieChart, Scale, UserPlus, Users,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ActivityChart, BreakdownChart, C, FlowChart, MiniBars, RepaymentChart } from '@/components/charts'
import { EntryRow } from '@/components/EntryList'
import { AnimatedMoney, Avatar, EmptyState, ErrorState, ListSkeleton, Money, PageHeader } from '@/components/shared'
import { Button, Card, CardHeader, Select, Skeleton } from '@/components/ui/primitives'
import { useActions } from '@/context/actions'
import { useAuth } from '@/context/auth'
import { cn } from '@/lib/utils'
import { useCharts, useNotifications, useRecent, useSummary } from '@/services/queries'
import type { DashboardSummary, MonthFlow, PersonBalanceRow } from '@/types'
import { chartNum, formatDate } from '@/utils/format'

function greeting(d: Date) {
  const h = d.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/** Whole-number percentage of part / whole, or null when there is nothing to measure. */
function percent(part: number, whole: number) {
  if (!(whole > 0)) return null
  return Math.round((part / whole) * 100)
}

/* ───────── KPI cards ───────── */

function Kpi({ label, icon, value, sub, bars, color, to }: { label: string; icon: ReactNode; value: ReactNode; sub: ReactNode; bars?: number[]; color: string; to: string }) {
  return (
    <Link to={to} aria-label={t('{label}: open details', { label })} className="group block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <Card className="interactive-card h-full p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-foreground">{t(label)}</p>
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg [&>svg]:h-4 [&>svg]:w-4"
          style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
          data-kpi-icon>
          {icon}
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="display-num truncate text-[24px] leading-none text-foreground sm:text-[28px]">{value}</p>
          <p className="mt-2 text-[12px] text-muted-foreground">{sub}</p>
        </div>
        {bars && <MiniBars values={bars} color={color} className="hidden shrink-0 sm:block" />}
      </div>
    </Card>
    </Link>
  )
}

function KpiRow({ s, months }: { s: DashboardSummary; months?: MonthFlow[] }) {
  const recv = s.position === 'NET_RECEIVABLE'
  const pay = s.position === 'NET_PAYABLE'
  const series = (k: 'lent' | 'borrowed' | 'received') => months?.slice(-12).map((m) => chartNum(m[k]))
  const overdue = s.overdue_receivables + s.overdue_payables
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label={t('Owed to you')} icon={<ArrowUpRight />} value={<AnimatedMoney value={s.outstanding_receivable} className="font-semibold" />}
        sub={t('{count} open · owed to you', { count: s.open_receivables })} bars={series('lent')} color={C.receivable} to="/money-given" />
      <Kpi label={t('You owe')} icon={<ArrowDownLeft />} value={<AnimatedMoney value={s.outstanding_payable} className="font-semibold" />}
        sub={t('{count} open · you owe', { count: s.open_payables })} bars={series('borrowed')} color={C.payable} to="/money-received" />
      <Kpi label={t('Net position')} icon={<Scale />} value={<AnimatedMoney value={s.net_position} sign className="font-semibold" />}
        sub={<span className={cn('font-medium', recv ? 'text-success' : pay ? 'text-warning' : 'text-foreground')}>{recv ? t('Net receivable') : pay ? t('Net payable') : t('All settled')}</span>}
        bars={series('received')} color={C.lent} to="/reports" />
      <Kpi label={t('Overdue')} icon={<Clock3 />} color="var(--danger)" to="/transactions?overdue=true" value={<span className="tabular">{digits(overdue)}</span>}
        sub={overdue ? <span className="font-medium text-danger">{t('Past their expected date')}</span> : 'Nothing past due'} />
    </div>
  )
}

/* ───────── Charts ───────── */

function FlowCard({ s, months, setMonths, charts }: { s: DashboardSummary; months: number; setMonths: (m: number) => void; charts: ReturnType<typeof useCharts> }) {
  const totals: [string, string, string][] = [['Lent', s.total_lent, C.lent], ['Borrowed', s.total_borrowed, C.borrowed], ['Received back', s.total_received_back, C.received], ['Returned', s.total_returned, C.returned]]
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        icon={<BarChart3 />}
        title={t('Money flow')}
        subtitle={t('Money you lent and borrowed each month.')}
        action={
          <Select aria-label={t('Chart period')} value={String(months)} onChange={(e) => setMonths(Number(e.target.value))} className="h-8 w-auto text-[13px]">
            <option value="6">{t('Last 6 months')}</option>
            <option value="12">{t('Last 12 months')}</option>
          </Select>
        }
      />
      <dl className="mx-5 mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-border px-4 py-3 sm:grid-cols-4">
        {totals.map(([label, v, color]) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-[12px] text-muted-foreground"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />{t(label)} <span className="text-text-muted">{t('· all time')}</span></dt>
            <dd className="mt-0.5 text-[15px] font-semibold text-foreground"><Money value={v} className="font-semibold" /></dd>
          </div>
        ))}
      </dl>
      <div className="px-2 pb-4 pt-3 sm:px-3">
        {charts.isLoading ? <Skeleton className="mx-2 h-[260px]" /> : charts.error ? <ErrorState error={charts.error} onRetry={() => charts.refetch()} compact /> : charts.data && <FlowChart months={charts.data.months} />}
      </div>
    </Card>
  )
}

function SplitCard({ charts }: { charts: ReturnType<typeof useCharts> }) {
  const d = charts.data
  const r = d ? chartNum(d.receivable) : 0
  const p = d ? chartNum(d.payable) : 0
  const rows: [string, string, number | null, string][] = d ? [
    ['Owed to you', d.receivable, percent(r, r + p), C.receivable],
    ['You owe', d.payable, percent(p, r + p), C.payable],
  ] : []
  return (
    <Card className="flex flex-col">
      <CardHeader icon={<PieChart />} title={t('Receivable vs payable')} subtitle={t('What is still outstanding right now.')} />
      <div className="flex flex-1 flex-col justify-center px-5 pb-5 pt-2">
        {charts.isLoading ? <Skeleton className="h-[220px]" /> : charts.error ? <ErrorState error={charts.error} onRetry={() => charts.refetch()} compact /> : d && (
          <>
            <BreakdownChart receivable={d.receivable} payable={d.payable} height={210} legend={false}
              center={<><p className="display-num text-[20px] leading-tight text-foreground"><AnimatedMoney value={(r + p).toFixed(2)} className="font-semibold" /></p><p className="text-[12px] text-muted-foreground">{t('Outstanding')}</p></>} />
            {r + p > 0 && (
              <ul className="mt-2 space-y-2.5">
                {rows.map(([label, v, pc, color]) => (
                  <li key={label} className="flex items-center gap-3 text-[13px]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                    <span className="flex-1 text-foreground">{t(label)}</span>
                    <Money value={v} className="font-semibold text-foreground" />
                    <span className="w-10 text-right tabular text-muted-foreground">{digits(pc ?? 0)}%</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Card>
  )
}

/* ───────── Side lists ───────── */

function UpcomingCard() {
  const notes = useNotifications()
  const items = notes.data?.items.slice(0, 4) ?? []
  return (
    <Card>
      <CardHeader icon={<CalendarClock />} title={t('Upcoming repayments')} action={<Button variant="secondary" size="sm" asChild><Link to="/transactions">{t('View all')}</Link></Button>} />
      <div className="px-5 pb-4 pt-3">
        {notes.isLoading ? <Skeleton className="h-28" /> : items.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">{t('No upcoming or overdue repayments.')}</p>
        ) : (
          <ol className="relative">
            {items.map((n, i) => (
              <li key={n.transaction_id} className="relative flex items-start gap-3 pb-4 last:pb-0">
                <div className="w-12 shrink-0 text-[12px] leading-tight text-muted-foreground">
                  <p className="font-medium text-foreground">{formatDate(n.expected_date, 'MMM d')}</p>
                  <p>{formatDate(n.expected_date, 'EEE')}</p>
                </div>
                <div className="relative flex flex-col items-center self-stretch">
                  <span className={cn('mt-1 h-2.5 w-2.5 rounded-full ring-4 ring-card', n.kind === 'OVERDUE' ? 'bg-danger' : 'bg-foreground')} />
                  {i < items.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <Link to={`/people/${n.person_id}`} className="min-w-0 flex-1 hover:underline">
                  <p className="truncate text-[13px] font-medium text-foreground">
                    {n.direction === 'RECEIVABLE' ? t('{name} repays you', { name: n.person_name }) : t('You repay {name}', { name: n.person_name })}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    <Money value={n.outstanding} /> · {n.kind === 'OVERDUE' ? t('{days}d overdue', { days: n.days }) : n.days === 0 ? t('due today') : t('in {days}d', { days: n.days })}
                  </p>
                </Link>
                <Avatar name={n.person_name} size={26} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  )
}

function BalanceList({ title, rows, tone, empty }: { title: string; rows: PersonBalanceRow[]; tone: 'receivable' | 'payable'; empty: string }) {
  return (
    <div>
      <p className="px-5 pb-1 pt-3 text-[12px] font-medium text-muted-foreground">{title}</p>
      {rows.length === 0 ? (
        <p className="px-5 pb-2 text-xs text-text-muted">{empty}</p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.person_id}>
              <Link to={`/people/${r.person_id}`} className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-surface">
                <Avatar name={r.name} size={28} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{r.name}</span>
                <Money value={tone === 'receivable' ? r.receivable : r.payable} tone={tone} className="text-[13px] font-semibold" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function BalancesCard({ s }: { s: DashboardSummary }) {
  return (
    <Card className="pb-3">
      <CardHeader icon={<Users />} title={t('Outstanding balances')} action={<Button variant="secondary" size="sm" asChild><Link to="/people">{t('View all')}</Link></Button>} />
      <BalanceList title={t('They owe you')} rows={s.top_receivables.slice(0, 3)} tone="receivable" empty={t('Nobody owes you anything.')} />
      <BalanceList title={t('You owe')} rows={s.top_payables.slice(0, 3)} tone="payable" empty={t('You don\'t owe anyone.')} />
    </Card>
  )
}

function ChartCard({ icon, title, subtitle, loading, error, retry, children }: {
  icon: ReactNode; title: string; subtitle: string; loading: boolean; error: unknown; retry: () => void; children: ReactNode
}) {
  return (
    <Card>
      <CardHeader icon={icon} title={title} subtitle={subtitle} action={<Button variant="secondary" size="sm" asChild><Link to="/reports">{t('Reports')}</Link></Button>} />
      <div className="px-2 pb-4 pt-3 sm:px-3">
        {loading ? <Skeleton className="mx-2 h-[260px]" /> : error ? <ErrorState error={error} onRetry={retry} compact /> : children}
      </div>
    </Card>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const a = useActions()
  const [now] = useState(() => new Date())
  const [months, setMonths] = useState(12)
  const summary = useSummary()
  const charts = useCharts(months)
  const recent = useRecent(8)
  const s = summary.data
  const noData = s && s.total_lent === '0.00' && s.total_borrowed === '0.00'

  return (
    <>
      <section className="ink relative mb-5 overflow-hidden rounded-card border border-border px-5 py-6 sm:px-7 sm:py-7">
        {/* soft emerald glow + faint ledger rules, purely decorative */}
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden className="ledger-lines pointer-events-none absolute inset-0 opacity-60" />
      <PageHeader
        className="relative mb-0"
        eyebrow={`${t(greeting(now))} 👋 · ${formatDate(now.toISOString(), 'EEEE, d MMMM')}`}
        title={t('Hello, {name}', { name: user?.full_name.split(' ')[0] ?? '' })}
        subtitle={t('Here\'s your ledger overview: what\'s owed, in both directions.')}
        actions={
          <>
            <Button variant="secondary" onClick={() => a.newLoan('LENT')}><ArrowUpRight className="h-4 w-4 text-warning" /> {t('Give money')}</Button>
            <Button variant="secondary" onClick={() => a.newLoan('BORROWED')}><ArrowDownLeft className="h-4 w-4 text-success" /> {t('Receive money')}</Button>
            <Button onClick={() => a.repay()}><HandCoins className="h-4 w-4" /> {t('Record repayment')}</Button>
          </>
        }
      />
      </section>

      {summary.isError ? (
        <Card><ErrorState error={summary.error} onRetry={() => summary.refetch()} /></Card>
      ) : !s ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px]" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {noData && (
            <Card>
              <EmptyState
                icon={<CircleDollarSign className="h-5 w-5" />}
                title={t('Record your first transaction')}
                body={t('Add a person, then record money you gave or received. Your balances and charts appear here automatically.')}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button onClick={() => a.addPerson()}><UserPlus className="h-4 w-4" /> {t('Add a person')}</Button>
                    <Button variant="secondary" onClick={() => a.newLoan('LENT')}>{t('Give money')}</Button>
                  </div>
                }
              />
            </Card>
          )}

          {(s.overdue_receivables > 0 || s.overdue_payables > 0) && (
            <div role="status" className="flex items-start gap-3 rounded-card border border-border bg-card px-4 py-3 text-[13px] text-foreground shadow-card">
              <span className="animate-soft-ping flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-danger-soft text-danger"><AlertTriangle className="h-3.5 w-3.5" /></span>
              <p className="pt-0.5 leading-relaxed">
                {s.overdue_receivables > 0 && (
                  <>{tn(s.overdue_receivables, '{count} overdue repayment is owed to you.', '{count} overdue repayments are owed to you.')}{' '}</>
                )}
                {s.overdue_payables > 0 && (
                  <>{tn(s.overdue_payables, '{count} overdue payment you owe.', '{count} overdue payments you owe.')}{' '}</>
                )}
                <Link to="/transactions?overdue=true" className="font-semibold underline underline-offset-2">{t('View overdue')}</Link>
              </p>
            </div>
          )}

          <KpiRow s={s} months={charts.data?.months} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <FlowCard s={s} months={months} setMonths={setMonths} charts={charts} />
            <SplitCard charts={charts} />
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            icon={<Activity />}
            title={t('Recent activity')}
            subtitle={t('Latest recorded transactions and repayments.')}
            action={<Button variant="secondary" size="sm" asChild><Link to="/transactions">{t('View all')}</Link></Button>}
          />
          <div className="mt-3 pb-2">
            {recent.isLoading ? (
              <ListSkeleton rows={5} />
            ) : recent.isError ? (
              <ErrorState error={recent.error} onRetry={() => recent.refetch()} compact />
            ) : recent.data?.items.length ? (
              <ul className="divide-y divide-border border-t border-border">{recent.data.items.map((e) => <EntryRow key={e.id} e={e} />)}</ul>
            ) : (
              <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={t('No activity yet')} body={t('Transactions you record will show up here.')} />
            )}
          </div>
        </Card>
        <div className="space-y-4">
          <UpcomingCard />
          {s && !summary.isError && <BalancesCard s={s} />}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard icon={<HandCoins />} title={t('Repayment activity')} subtitle={t('Money received back vs returned, by month.')} loading={charts.isLoading} error={charts.error} retry={() => charts.refetch()}>
          {charts.data && <RepaymentChart months={charts.data.months} />}
        </ChartCard>
        <ChartCard icon={<BarChart3 />} title={t('Transaction activity')} subtitle={t('Loans and repayments recorded per month.')} loading={charts.isLoading} error={charts.error} retry={() => charts.refetch()}>
          {charts.data && <ActivityChart months={charts.data.months} />}
        </ChartCard>
      </div>
    </>
  )
}
