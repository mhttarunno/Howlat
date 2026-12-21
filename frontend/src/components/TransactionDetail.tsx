import { zodResolver } from '@hookform/resolvers/zod'
import { Clock, HandCoins, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { handleSubmitError } from '@/components/forms/helpers'
import { useActions } from '@/context/actions'
import { useAuth } from '@/context/auth'
import { useLedgerMutations, useTransaction } from '@/services/queries'
import { ApiError } from '@/services/api'
import { formatDate, formatMoney, isReceivableSide } from '@/utils/format'
import { clean, moneyString, toCents } from '@/utils/validation'
import type { RepaymentBrief, Transaction } from '@/types'
import { EntryTypeBadge } from './EntryList'
import { ErrorState, Money, StatusBadge } from './shared'
import { Badge, Button, ConfirmDialog, Dialog, Field, Input, Skeleton } from './ui/primitives'
import { t, tn } from '@/i18n'

const editSchema = z.object({
  amount: moneyString,
  repayment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
  payment_method: z.string().trim().max(40).optional().or(z.literal('')),
  description: z.string().trim().max(500).optional().or(z.literal('')),
})
type EditForm = z.infer<typeof editSchema>

function RepaymentEditDialog({ txn, rep, onClose }: { txn: Transaction; rep: RepaymentBrief; onClose: () => void }) {
  const { updateRepayment } = useLedgerMutations()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: { amount: rep.amount, repayment_date: rep.repayment_date, payment_method: rep.payment_method ?? '', description: rep.description ?? '' },
  })
  const maxCents = toCents(txn.outstanding) + toCents(rep.amount)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t('Edit repayment')} description={t('Changes are immutably recorded in the audit trail.')}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
        if (toCents(v.amount) > maxCents) { setError('amount', { message: 'This would exceed the transaction amount' }); return }
        try {
          await updateRepayment.mutateAsync({ id: rep.id, amount: v.amount.trim(), repayment_date: v.repayment_date, payment_method: clean(v.payment_method) ?? null, description: clean(v.description) ?? null })
          toast.success(t('Repayment updated'))
          onClose()
        } catch (e) { handleSubmitError(e, setError) }
      })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('Amount')} required htmlFor="e-amount" error={errors.amount?.message}><Input id="e-amount" inputMode="decimal" aria-invalid={!!errors.amount} {...register('amount')} /></Field>
          <Field label={t('Date')} required htmlFor="e-date" error={errors.repayment_date?.message}><Input id="e-date" type="date" min={txn.transaction_date} {...register('repayment_date')} /></Field>
        </div>
        <Field label={t('Payment method')} htmlFor="e-method"><Input id="e-method" {...register('payment_method')} /></Field>
        <Field label={t('Description')} htmlFor="e-desc"><Input id="e-desc" {...register('description')} /></Field>
        <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end sm:gap-3.5">
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" loading={isSubmitting}>{t('Save changes')}</Button>
        </div>
      </form>
    </Dialog>
  )
}

export function TransactionDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useTransaction(id)
  const a = useActions()
  const { user } = useAuth()
  const { deleteLoan, deleteRepayment } = useLedgerMutations()
  const [editRep, setEditRep] = useState<RepaymentBrief | null>(null)
  const [delRep, setDelRep] = useState<RepaymentBrief | null>(null)
  const [delLoan, setDelLoan] = useState(false)
  const txn = q.data
  const recv = txn?.transaction_type === 'LENT'
  const fullyPaid = txn?.status === 'FULLY_PAID'

  const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : t('Something went wrong'))

  return (
    <>
      <Dialog open onOpenChange={(o) => !o && onClose()} wide title={txn ? (recv ? t('Money lent') : t('Money borrowed')) : t('Transaction')} description={txn ? t('Reference #{ref}', { ref: txn.ref }) : undefined}>
        {q.isLoading && <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-32" /></div>}
        {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} compact />}
        {txn && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <EntryTypeBadge type={txn.transaction_type} />
              <StatusBadge status={txn.status} />
              {txn.is_overdue && <Badge tone="danger"><Clock className="h-3 w-3" /> {t('Overdue')}</Badge>}
              <Link to={`/people/${txn.person_id}`} onClick={onClose} className="ml-auto text-sm font-semibold text-primary hover:underline">
                {txn.person_name}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border p-4 text-center">
              <div>
                <p className="text-[12px] text-muted-foreground">{t('Original')}</p>
                <p className="display-num mt-1 text-[18px] text-foreground sm:text-[22px]"><Money value={txn.amount} /></p>
              </div>
              <div className="border-x border-border">
                <p className="text-[12px] text-muted-foreground">{t('Repaid')}</p>
                <p className="display-num mt-1 text-[18px] text-foreground sm:text-[22px]"><Money value={txn.paid_total} /></p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">{t('Outstanding')}</p>
                <p className="display-num mt-1 text-[18px] sm:text-[22px]"><Money value={txn.outstanding} tone={isReceivableSide(txn.transaction_type) ? 'receivable' : 'payable'} /></p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-surface p-4 text-sm">
              <div><dt className="text-xs text-muted-foreground">{recv ? t('Date given') : t('Date received')}</dt><dd className="font-medium text-foreground mt-0.5">{formatDate(txn.transaction_date)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{recv ? t('Expected repayment') : t('Expected return')}</dt><dd className="font-medium text-foreground mt-0.5">{formatDate(txn.expected_date)}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-muted-foreground">{t('Description')}</dt><dd className="font-medium text-foreground mt-0.5">{txn.description || '—'}</dd></div>
              {txn.notes && <div className="col-span-2"><dt className="text-xs text-muted-foreground">{t('Notes')}</dt><dd className="whitespace-pre-wrap font-medium text-foreground mt-0.5">{txn.notes}</dd></div>}
            </dl>

            <section>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">{t('Repayment history ({count})', { count: txn.repayments.length })}</h4>
                {!fullyPaid && (
                  <Button size="sm" variant="secondary" onClick={() => { onClose(); a.repay({ transactionId: txn.id, personId: txn.person_id, direction: txn.transaction_type }) }}>
                    <HandCoins className="h-3.5 w-3.5 text-primary" /> {t('Record repayment')}
                  </Button>
                )}
              </div>
              {txn.repayments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">{t('No repayments recorded yet.')}</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {txn.repayments.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 px-3.5 py-3 hover:bg-surface/70 transition-colors">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold"><Money value={r.amount} tone={recv ? 'receivable' : 'payable'} /></p>
                        <p className="truncate text-xs text-muted-foreground mt-0.5">{formatDate(r.repayment_date)}{r.payment_method ? ` · ${r.payment_method}` : ''}{r.description ? ` · ${r.description}` : ''}</p>
                      </div>
                      <Button variant="ghost" size="icon" aria-label={t('Edit repayment')} onClick={() => setEditRep(r)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="danger-ghost" size="icon" aria-label={t('Delete repayment')} onClick={() => setDelRep(r)}><Trash2 className="h-4 w-4" /></Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
              <Button variant="danger-ghost" onClick={() => setDelLoan(true)}><Trash2 className="h-4 w-4" /> {t('Delete transaction')}</Button>
              <Button variant="secondary" onClick={() => { onClose(); a.editLoan(txn) }}><Pencil className="h-4 w-4" /> {t('Edit transaction')}</Button>
            </div>
          </div>
        )}
      </Dialog>

      {txn && editRep && <RepaymentEditDialog txn={txn} rep={editRep} onClose={() => setEditRep(null)} />}

      <ConfirmDialog open={!!delRep} onOpenChange={(o) => !o && setDelRep(null)} title={t('Delete this repayment?')} confirmLabel={t('Delete repayment')} loading={deleteRepayment.isPending}
        description={delRep ? t('The outstanding balance will go back up by {amount}. A permanent record of the deletion is kept in the audit trail.', { amount: formatMoney(delRep.amount, user?.currency) }) : ''}
        onConfirm={() => delRep && deleteRepayment.mutate(delRep.id, { onSuccess: () => { toast.success(t('Repayment deleted')); setDelRep(null) }, onError: fail })} />

      <ConfirmDialog open={delLoan} onOpenChange={setDelLoan} title={t('Delete this transaction?')} confirmLabel={t('Delete transaction')} loading={deleteLoan.isPending}
        description={txn && txn.repayments.length > 0
          ? tn(txn.repayments.length, 'This removes the transaction and its {count} repayment from your balances and reports. A full snapshot is kept in the audit trail.', 'This removes the transaction and its {count} repayments from your balances and reports. A full snapshot is kept in the audit trail.')
          : t('This removes the transaction from your balances and reports. A full snapshot is kept in the audit trail.')}
        onConfirm={() => deleteLoan.mutate(id, { onSuccess: () => { toast.success(t('Transaction deleted')); setDelLoan(false); onClose() }, onError: fail })} />
    </>
  )
}
