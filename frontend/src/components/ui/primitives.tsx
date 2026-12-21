import { t } from '@/i18n'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as AlertPrimitive from '@radix-ui/react-alert-dialog'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Eye, EyeOff, Loader2, X } from 'lucide-react'
import { forwardRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/* ───────── Button ───────── */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
  {
    variants: {
      variant: {
        /* Near-black solid action */
        primary: 'bg-primary text-primary-foreground shadow-card hover:bg-primary-hover hover:shadow-glow',
        /* White with a hairline border */
        secondary: 'bg-secondary border border-border text-secondary-foreground shadow-card hover:border-border-hover hover:bg-surface',
        /* Hairline outline, no fill */
        outline: 'border border-border text-foreground hover:border-border-hover hover:bg-surface',
        ghost: 'text-muted-foreground hover:bg-surface hover:text-foreground',
        /* Underlined text action, e.g. "Read more" */
        link: 'h-auto rounded-none px-0 text-[13px] font-medium text-foreground underline-offset-4 hover:underline active:scale-100',
        success: 'bg-success text-white hover:opacity-90',
        danger: 'bg-danger text-white hover:opacity-90',
        'danger-ghost': 'text-danger hover:bg-danger-soft',
      },
      size: { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4', lg: 'h-11 px-5 text-[15px]', icon: 'h-9 w-9' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, loading, children, disabled, type = 'button', ...p }, ref) => {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp ref={ref} type={asChild ? undefined : type} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} {...p}>
      {asChild ? children : (<>{loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}</>)}
    </Comp>
  )
})
Button.displayName = 'Button'

/* ───────── Card ───────── */
export function Card({ className, elevated, ...p }: HTMLAttributes<HTMLDivElement> & { elevated?: boolean }) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-card border border-border text-card-foreground shadow-card transition-shadow duration-200',
        elevated ? 'bg-card-elevated' : 'bg-card',
        className,
      )}
      {...p}
    />
  )
}
export function CardHeader({ title, subtitle, action, icon, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 px-5 pt-5', className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <span className="mt-px text-foreground [&>svg]:h-[18px] [&>svg]:w-[18px]">{icon}</span>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-tight tracking-tight text-foreground">{title}</h3>
          {subtitle && <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/* ───────── Form controls ───────── */
const field = 'w-full rounded-lg border border-input bg-input-bg px-3 text-foreground shadow-card placeholder:text-text-muted transition-all duration-150 hover:border-border-hover focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/10 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/15'
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, 'h-10', className)} {...p} />
))
Input.displayName = 'Input'

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => {
  const [show, setShow] = useState(false)
  return (
    <div className="relative w-full">
      <input
        ref={ref}
        type={show ? 'text' : 'password'}
        className={cn(field, 'h-10 pr-10', className)}
        {...p}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-pressed={show}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={show ? t('Hide password') : t('Show password')}
      >
        {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  )
})
PasswordInput.displayName = 'PasswordInput'
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, 'min-h-[84px] py-2 resize-none', className)} {...p} />
))
Textarea.displayName = 'Textarea'
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...p }, ref) => (
  <select ref={ref} className={cn(field, 'h-10 appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9 cursor-pointer', className)}
    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%239b9b97' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...p}>
    {children}
  </select>
))
Select.displayName = 'Select'

export function Field({ label, error, hint, required, htmlFor, children, className }: {
  label: string; error?: string; hint?: string; required?: boolean; htmlFor?: string; children: ReactNode; className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-foreground">
        {label}{required && <span className="text-danger" aria-hidden> *</span>}
      </label>
      {children}
      {error ? <p role="alert" className="text-xs text-danger font-medium">{t(error)}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

/* ───────── Badge ───────── */
const badge = cva('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors', {
  variants: {
    tone: {
      neutral: 'bg-surface text-muted-foreground',
      success: 'bg-success-soft text-success',
      danger: 'bg-danger-soft text-danger',
      warning: 'bg-warning-soft text-warning',
      info: 'bg-info-soft text-info',
      brand: 'bg-primary text-primary-foreground',
      'brand-soft': 'bg-primary-soft text-foreground',
    },
  },
  defaultVariants: { tone: 'neutral' },
})
export function Badge({ tone, className, ...p }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...p} />
}

/* ───────── Skeleton / Spinner ───────── */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton-shimmer rounded-card', className)} />
}
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-primary', className)} aria-label={t('Loading')} />
}

/* ───────── Dialog (bottom sheet on phones, centred modal on larger screens) ───────── */
export function Dialog({ open, onOpenChange, title, description, children, wide }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: ReactNode; wide?: boolean
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="animate-overlay fixed inset-0 z-50 bg-overlay backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className={cn(
            'animate-modal fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-card text-foreground shadow-pop outline-none',
            'bottom-0 inset-x-0 rounded-t-2xl border border-border sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:rounded-2xl',
            wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-lg font-semibold tracking-tight text-foreground">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className={cn('mt-0.5 text-[13px] text-muted-foreground', !description && 'sr-only')}>
                {description ?? title}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-foreground cursor-pointer active:scale-95" aria-label={t('Close')}>
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pt-3 sm:px-6 safe-bottom">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/* ───────── Confirm dialog (for every delete / reverse) ───────── */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Delete', loading, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: ReactNode; confirmLabel?: string; loading?: boolean; onConfirm: () => void
}) {
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className="animate-overlay fixed inset-0 z-[60] bg-overlay backdrop-blur-[2px]" />
        <AlertPrimitive.Content className="animate-modal fixed bottom-0 inset-x-0 z-[60] w-full rounded-t-2xl border border-border bg-card p-6 shadow-pop outline-none sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:max-w-md sm:rounded-2xl">
          <AlertPrimitive.Title className="text-lg font-semibold tracking-tight text-foreground">{title}</AlertPrimitive.Title>
          <AlertPrimitive.Description asChild><div className="mt-2 text-sm text-muted-foreground leading-relaxed">{description}</div></AlertPrimitive.Description>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end sm:gap-3.5 safe-bottom">
            <AlertPrimitive.Cancel asChild><Button variant="secondary">{t('Cancel')}</Button></AlertPrimitive.Cancel>
            <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  )
}
