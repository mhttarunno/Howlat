import { t } from '@/i18n'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button, Dialog, Field, Input, Textarea } from '@/components/ui/primitives'
import { usePersonMutations } from '@/services/queries'
import { clean, personSchema, type PersonForm } from '@/utils/validation'
import type { Person } from '@/types'
import { handleSubmitError } from './helpers'

export function PersonDialog({ person, onClose, onCreated }: { person?: Person; onClose: () => void; onCreated?: (p: Person) => void }) {
  const { create, update } = usePersonMutations()
  const editing = !!person
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<PersonForm>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      name: person?.name ?? '', phone: person?.phone ?? '', email: person?.email ?? '',
      address: person?.address ?? '', notes: person?.notes ?? '',
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      if (editing) {
        // Empty string -> null clears the field on the server.
        await update.mutateAsync({
          id: person.id, name: v.name.trim(), phone: clean(v.phone) ?? null, email: clean(v.email) ?? null,
          address: clean(v.address) ?? null, notes: clean(v.notes) ?? null,
        })
        toast.success(t('Changes saved'))
      } else {
        const created = await create.mutateAsync({
          name: v.name.trim(), phone: clean(v.phone), email: clean(v.email), address: clean(v.address), notes: clean(v.notes),
        })
        toast.success(t('{name} added', { name: created.name }))
        onCreated?.(created)
      }
      onClose()
    } catch (e) {
      handleSubmitError(e, setError)
    }
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={editing ? t('Edit person') : t('Add person')}
      description={t('A person can both lend to you and borrow from you — no fixed role.')}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('Full name')} required htmlFor="p-name" error={errors.name?.message}>
          <Input id="p-name" autoFocus autoComplete="off" aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('Phone')} htmlFor="p-phone" error={errors.phone?.message}>
            <Input id="p-phone" inputMode="tel" autoComplete="off" {...register('phone')} />
          </Field>
          <Field label={t('Email')} htmlFor="p-email" error={errors.email?.message}>
            <Input id="p-email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
        </div>
        <Field label={t('Address')} htmlFor="p-address" error={errors.address?.message}>
          <Input id="p-address" autoComplete="off" {...register('address')} />
        </Field>
        <Field label={t('Notes')} htmlFor="p-notes" error={errors.notes?.message}>
          <Textarea id="p-notes" {...register('notes')} />
        </Field>
        <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end sm:gap-3.5">
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" loading={isSubmitting}>{editing ? t('Save changes') : t('Add person')}</Button>
        </div>
      </form>
    </Dialog>
  )
}
