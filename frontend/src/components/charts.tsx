import { digits, t, tn } from '@/i18n'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useId, type ReactNode } from 'react'
import { useAuth } from '@/context/auth'
import { chartNum, compactMoney, formatMoney, formatMonth } from '@/utils/format'
import type { MonthFlow } from '@/types'

/* One hue per concept (tokens in index.css), the same on every chart and in both themes:
   lent = indigo, borrowed and "you owe" = amber, received back and "owed to you" = emerald,
   returned = rose, activity = violet. */
export const C = {
  receivable: 'var(--chart-received)',
  payable: 'var(--chart-borrowed)',
  lent: 'var(--chart-lent)',
  borrowed: 'var(--chart-borrowed)',
  received: 'var(--chart-received)',
  returned: 'var(--chart-returned)',
  accent: 'var(--chart-activity)',
  grid: 'var(--border)',
  axis: 'var(--muted-foreground)',
}
const legendStyle = { fontSize: 12, paddingTop: 8, color: 'var(--muted-foreground)' }
const cursorFill = { fill: 'var(--surface)', radius: 6 }

/** Vertical gradient from a concept's main colour to its lighter partner. */
function Grad({ id, from, to, opacity = [1, 0.85] }: { id: string; from: string; to: string; opacity?: [number, number] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={from} stopOpacity={opacity[0]} />
      <stop offset="100%" stopColor={to} stopOpacity={opacity[1]} />
    </linearGradient>
  )
}
/** Unique, url()-safe ids for gradient defs, so several charts can share a page. */
function useGradIds<K extends string>(...keys: K[]) {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return Object.fromEntries(keys.map((k) => [k, `${base}-${k}`])) as Record<K, string>
}

interface Row { label: string; month: string; lent: number; borrowed: number; received: number; returned: number; activity: number; raw: MonthFlow }
const toRows = (months: MonthFlow[], pattern = 'MMM'): Row[] =>
  months.map((m) => ({
    label: formatMonth(m.month, pattern), month: m.month, raw: m,
    lent: chartNum(m.lent), borrowed: chartNum(m.borrowed), received: chartNum(m.received), returned: chartNum(m.returned),
    activity: m.loan_count + m.repayment_count,
  }))

type TipPayload = { name?: string; dataKey?: string; color?: string; payload: Row }
function Tip({ active, payload, label, kind }: { active?: boolean; payload?: TipPayload[]; label?: string; kind: 'flow' | 'repay' | 'activity' }) {
  const { user } = useAuth()
  if (!active || !payload?.length) return null
  const raw = payload[0]!.payload.raw
  const cur = user?.currency ?? 'BDT'
  const lines =
    kind === 'flow' ? [['Lent', raw.lent, C.lent], ['Borrowed', raw.borrowed, C.borrowed]]
    : kind === 'repay' ? [['Received back', raw.received, C.received], ['Returned', raw.returned, C.returned]]
    : []
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground shadow-pop">
      <p className="mb-1.5 font-semibold text-foreground">{t(String(label))}</p>
      {kind === 'activity' ? (
        <div className="space-y-1 text-muted-foreground">
          <p>{tn(raw.loan_count, '{count} new loan', '{count} new loans')}</p>
          <p>{tn(raw.repayment_count, '{count} repayment', '{count} repayments')}</p>
        </div>
      ) : lines.map(([name, v, color]) => (
        <p key={name as string} className="flex items-center gap-2 py-0.5">
          <span className="h-2 w-2 rounded-full" style={{ background: color as string }} />
          <span className="text-muted-foreground">{name as string}</span>
          <span className="ml-auto pl-4 font-semibold tabular text-foreground">{formatMoney(v as string, cur)}</span>
        </p>
      ))}
    </div>
  )
}

const axisProps = { tick: { fill: C.axis, fontSize: 11 }, tickLine: false, axisLine: false } as const

function useCompact() {
  const { user } = useAuth()
  const cur = user?.currency ?? 'BDT'
  return (v: number) => compactMoney(v, cur)
}

export function FlowChart({ months, pattern }: { months: MonthFlow[]; pattern?: string }) {
  const compact = useCompact()
  const data = toRows(months, pattern)
  const g = useGradIds('lent', 'borrowed')
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barGap={4}>
        <defs>
          <Grad id={g.lent} from="var(--chart-lent)" to="var(--chart-lent-2)" />
          <Grad id={g.borrowed} from="var(--chart-borrowed)" to="var(--chart-borrowed-2)" />
        </defs>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="4 4" />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} tickFormatter={compact} width={48} />
        <Tooltip cursor={cursorFill} content={<Tip kind="flow" />} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
        <Bar dataKey="lent" name={t('Lent')} fill={`url(#${g.lent})`} radius={[4, 4, 0, 0]} maxBarSize={16} />
        <Bar dataKey="borrowed" name={t('Borrowed')} fill={`url(#${g.borrowed})`} radius={[4, 4, 0, 0]} maxBarSize={16} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function RepaymentChart({ months, pattern }: { months: MonthFlow[]; pattern?: string }) {
  const compact = useCompact()
  const data = toRows(months, pattern)
  const g = useGradIds('rec', 'ret')
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <defs>
          <Grad id={g.rec} from="var(--chart-received)" to="var(--chart-received)" opacity={[0.28, 0]} />
          <Grad id={g.ret} from="var(--chart-returned)" to="var(--chart-returned)" opacity={[0.18, 0]} />
        </defs>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="4 4" />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} tickFormatter={compact} width={48} />
        <Tooltip content={<Tip kind="repay" />} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
        <Area type="monotone" dataKey="received" name={t('Received back')} stroke={C.received} strokeWidth={2.25} fill={`url(#${g.rec})`} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }} />
        <Area type="monotone" dataKey="returned" name={t('Returned by me')} stroke={C.returned} strokeWidth={2.25} strokeDasharray="5 4" fill={`url(#${g.ret})`} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function ActivityChart({ months, pattern }: { months: MonthFlow[]; pattern?: string }) {
  const data = toRows(months, pattern)
  const g = useGradIds('act', 'actNow')
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
        <defs>
          <Grad id={g.act} from="var(--chart-activity)" to="var(--chart-activity-2)" opacity={[0.55, 0.4]} />
          <Grad id={g.actNow} from="var(--chart-activity)" to="var(--chart-activity-2)" />
        </defs>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="4 4" />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} allowDecimals={false} width={40} tickFormatter={(v: number) => digits(v)} />
        <Tooltip cursor={cursorFill} content={<Tip kind="activity" />} />
        <Bar dataKey="activity" name={t('Entries')} fill={`url(#${g.act})`} radius={[4, 4, 0, 0]} maxBarSize={18}>
          {/* The current month at full strength, earlier months softer. */}
          {data.map((d, i) => <Cell key={d.month} fill={`url(#${i === data.length - 1 ? g.actNow : g.act})`} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function BreakdownChart({ receivable, payable, height = 260, legend = true, center }: { receivable: string; payable: string; height?: number; legend?: boolean; center?: ReactNode }) {
  const { user } = useAuth()
  const cur = user?.currency ?? 'BDT'
  const g = useGradIds('recv', 'pay')
  const data = [
    { name: t('Owed to you'), value: chartNum(receivable), raw: receivable, color: C.receivable, fill: `url(#${g.recv})` },
    { name: t('You owe'), value: chartNum(payable), raw: payable, color: C.payable, fill: `url(#${g.pay})` },
  ].filter((d) => d.value > 0)

  if (data.length === 0) return <p className="py-16 text-center text-sm text-muted-foreground">{t('Nothing outstanding. You\'re all settled.')}</p>
  return (
    <div className="relative" style={{ height }}>
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <defs>
          <linearGradient id={g.recv} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="var(--chart-received-2)" /><stop offset="100%" stopColor="var(--chart-received)" /></linearGradient>
          <linearGradient id={g.pay} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="var(--chart-borrowed-2)" /><stop offset="100%" stopColor="var(--chart-borrowed)" /></linearGradient>
        </defs>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="88%" paddingAngle={data.length > 1 ? 2 : 0} cornerRadius={4} stroke="none">
          {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
        </Pie>
        <Tooltip
          formatter={(_v, _n, item) => formatMoney((item.payload as { raw: string }).raw, cur)}
          contentStyle={{
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--card)',
            color: 'var(--foreground)',
            fontSize: 12,
            boxShadow: 'var(--shadow-pop)',
          }}
        />
        {legend && <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />}
      </PieChart>
    </ResponsiveContainer>
    {center && <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
    </div>
  )
}

/**
 * Compact "barcode" strip of thin bars for KPI cards: one bar per value, older values
 * fade out so the latest reads strongest. Purely visual; the figure beside it is the data.
 */
export function MiniBars({ values, className, color = 'var(--foreground)' }: { values: number[]; className?: string; color?: string }) {
  const max = Math.max(...values, 0)
  if (values.length === 0 || max <= 0) return null
  const w = 3, gap = 2.5, h = 28
  return (
    <svg aria-hidden width={values.length * (w + gap)} height={h} className={['minibars', className].filter(Boolean).join(' ')}>
      {values.map((v, i) => {
        const bh = Math.max(3, (v / max) * h)
        return <rect key={i} x={i * (w + gap)} y={h - bh} width={w} height={bh} rx={0.75} fill={color} opacity={0.22 + 0.78 * ((i + 1) / values.length)} style={{ animationDelay: `${200 + i * 30}ms` }} />
      })}
    </svg>
  )
}
