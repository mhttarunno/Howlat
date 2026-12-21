import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDownLeft, ArrowUpRight, BellRing, Check } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { handleSubmitError } from '@/components/forms/helpers'
import { HowlatLogo } from '@/components/Logo'
import { LanguageToggle } from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button, Field, Input, PasswordInput } from '@/components/ui/primitives'
import { useAuth } from '@/context/auth'
import { cn } from '@/lib/utils'
import { loginSchema, registerSchema } from '@/utils/validation'
import { t } from '@/i18n'

/* Underline fields, as in the sign-in reference: no box, a rule that darkens on focus. */
const lineField = 'h-11 rounded-none border-0 border-b border-input bg-transparent px-0 text-[15px] shadow-none hover:border-border-hover focus-visible:border-foreground focus-visible:ring-0 aria-[invalid=true]:border-danger'
/* The one heavy action on the page: solid ink with a hard offset shadow. */
const ctaButton = 'offset-shadow h-12 w-full rounded-lg border-2 border-foreground text-[15px] font-semibold active:scale-100'

type Mode = 'login' | 'register'

function AuthShell({ mode, title, subtitle, children, footer }: { mode: Mode; title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      {/* ────────── Form column ────────── */}
      <main className="flex min-h-dvh flex-col px-6 py-6 sm:px-10 lg:px-14 xl:px-20">
        <header className="flex items-center justify-between">
          <HowlatLogo size={34} tagline={null} />
          <div className="flex items-center gap-3">
            <p className="hidden text-[13px] text-muted-foreground sm:block">{t('Private money ledger')}</p>
            <LanguageToggle />
            <ThemeToggle className="lg:hidden" />
          </div>
        </header>

        <div className="mx-auto my-auto w-full max-w-[420px] py-10 animate-fade-in-up">
          <h1 className="text-[32px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-[38px]">{title}</h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">{subtitle}</p>

          <nav aria-label={t('Account')} className="mt-7 grid grid-cols-2 gap-3">
            <ModeLink to="/login" active={mode === 'login'}>{t('Sign in')}</ModeLink>
            <ModeLink to="/register" active={mode === 'register'}>{t('Create account')}</ModeLink>
          </nav>

          <div className="my-6 flex items-center gap-3 text-[12px] text-text-muted" aria-hidden>
            <span className="h-px flex-1 bg-border" /> {t('with your email')} <span className="h-px flex-1 bg-border" />
          </div>

          {children}

          <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground lg:justify-start">
          <span>{t('Private by design')}</span><span className="text-border-hover">|</span>
          <span>{t('Partial repayments')}</span><span className="text-border-hover">|</span>
          <span>{t('Built for ৳ and lakh/crore')}</span>
        </footer>
      </main>

      {/* ────────── Illustration (desktop) ────────── */}
      <Showcase />
    </div>
  )
}

function ModeLink({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-11 items-center justify-center rounded-lg border text-[14px] font-medium transition-colors',
        active ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-border-hover hover:bg-surface',
      )}>
      {children}
    </Link>
  )
}

/**
 * Right half: a faint hexagon lattice with floating cards that show what the ledger tracks.
 * Purely illustrative: it is hidden from assistive tech and labelled as sample figures.
 */
function Showcase() {
  return (
    <aside className="ink hex-pattern relative hidden overflow-hidden border-l border-border lg:block">
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[460px] w-[460px] rounded-full bg-primary/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-[400px] w-[400px] rounded-full bg-chart-lent/15 blur-3xl" />
      <div className="relative flex h-full flex-col p-8 xl:p-10">
        <div className="flex items-center justify-end gap-6 text-[13px] text-muted-foreground">
          {/* Each opens straight after sign-in: the app's guard sends you here first, then on. */}
          {([['/people', 'People'], ['/money-given', 'Loans'], ['/transactions', 'Repayments']] as const).map(([to, label]) => (
            <Link key={to} to="/login" state={{ from: to }} replace className="transition-colors hover:text-foreground" title={t('Sign in to open {page}', { page: t(label) })}>{t(label)}</Link>
          ))}
          <LanguageToggle variant="solid" />
          <ThemeToggle variant="solid" />
        </div>

        <div aria-hidden className="relative mx-auto my-auto h-[560px] w-full max-w-[540px]">
          {/* Net position */}
          <div className="absolute left-0 top-6 w-[280px] rounded-2xl border border-white/10 bg-gradient-to-br from-[#047857] to-[#022C22] p-5 text-white shadow-pop float-card">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-white/70">{t('Net position')}</span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-white/80">{t('Sample')}</span>
            </div>
            <p className="display-num mt-3 text-[30px] leading-none">+৳ 1,25,000</p>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-[12px]">
              <div><p className="flex items-center gap-1 text-white/60"><ArrowUpRight className="h-3 w-3 text-[#34D399]" /> {t('Owed to you')}</p><p className="mt-1 font-semibold">৳ 2,00,000</p></div>
              <div><p className="flex items-center gap-1 text-white/60"><ArrowDownLeft className="h-3 w-3 text-[#FBBF24]" /> {t('You owe')}</p><p className="mt-1 font-semibold">৳ 75,000</p></div>
            </div>
          </div>

          {/* Reminders */}
          <div className="absolute right-0 top-0 w-[220px] rounded-2xl border border-border bg-card p-4 shadow-elevated float-card">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <BellRing className="h-4 w-4" /> {t('Repayment reminders')}
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">{t('Due this week')}</p>
            <div className="mt-3 flex items-center">
              {['RH', 'NK', 'SA', 'TM'].map((n, i) => (
                <span key={n} className={cn('flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-avatar-bg text-[11px] font-semibold text-avatar-text', i > 0 && '-ml-2')}>{n}</span>
              ))}
              <span className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-foreground text-[11px] font-semibold text-background">+8</span>
            </div>
          </div>

          {/* Weekly repayments */}
          <div className="absolute right-0 top-[230px] w-[230px] rounded-2xl border border-border bg-card p-4 shadow-elevated float-card">
            <p className="text-[13px] font-semibold text-foreground">{t('Repaid this week')}</p>
            <p className="display-num mt-1 text-[20px] text-foreground">৳ 18,500</p>
            <div className="mt-3 flex items-end justify-between gap-1.5">
              {[22, 34, 16, 56, 28, 38, 18].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className={cn('minibar-html w-full origin-bottom rounded-sm bg-gradient-to-b from-chart-received to-chart-received/60', i !== 3 && 'opacity-35')} style={{ height: h, animation: `grow-y 0.6s ${0.5 + i * 0.06}s cubic-bezier(0.16, 1, 0.3, 1) backwards` }} />
                  <span className="text-[10px] text-text-muted">{'SMTWTFS'[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Repayment notification */}
          <div className="absolute bottom-0 left-6 w-[290px] rounded-2xl border border-border bg-card p-4 shadow-pop float-card">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"><Check className="h-4 w-4" /></span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground">{t('Rahim repaid ৳ 10,000')}</p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{t('Partial repayment · ৳ 15,000 still owed')}</p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="animate-grow-x h-full w-[40%] rounded-full bg-gradient-to-r from-chart-received to-chart-lent" />
            </div>
            <p className="mt-1.5 text-right text-[11px] text-muted-foreground">{t('40% repaid')}</p>
          </div>
        </div>

        <p className="text-[12px] text-muted-foreground">{t('Illustration with sample figures. Your ledger stays private to your account.')}</p>
      </div>
    </aside>
  )
}

function useRedirectTarget() {
  const loc = useLocation()
  return (loc.state as { from?: string } | null)?.from ?? '/'
}

export function LoginPage() {
  const { user, login } = useAuth()
  const nav = useNavigate()
  const from = useRedirectTarget()
  const [remember, setRemember] = useState(true)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  if (user) return <Navigate to={from} replace />

  return (
    <AuthShell
      mode="login"
      title={t('Welcome back')}
      subtitle={t('Sign in to see who owes you, and who you owe.')}
      footer={<>{t('New to Howlat?')} <Link to="/register" className="font-semibold text-foreground underline underline-offset-4">{t('Create an account')}</Link></>}
    >
      <form noValidate className="cascade space-y-5" onSubmit={handleSubmit(async (v) => {
        try { await login(v.email, v.password, remember); nav(from, { replace: true }) } catch (e) { handleSubmitError(e, setError) }
      })}>
        <Field label={t('Email')} htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} placeholder={t('you@example.com')} className={lineField} {...register('email')} />
        </Field>
        <Field label={t('Password')} htmlFor="password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} placeholder={t('Your password')} className={cn(lineField, 'pr-10')} {...register('password')} />
        </Field>

        <label className="flex cursor-pointer select-none items-start gap-2.5 pt-1">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="peer sr-only" />
          <span aria-hidden className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-border-hover text-background transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">
            {remember && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span className="text-[14px] leading-tight text-foreground">
            {t('Remember me')}
            <span className="block text-[12px] text-muted-foreground">{t('Stay signed in on this device. Untick on a shared computer.')}</span>
          </span>
        </label>

        <Button type="submit" size="lg" className={ctaButton} loading={isSubmitting}>
          {t('Sign in')}
        </Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { user, register: signUp } = useAuth()
  const nav = useNavigate()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) })
  if (user) return <Navigate to="/" replace />

  return (
    <AuthShell
      mode="register"
      title={t('Create your account')}
      subtitle={t('Track money lent and borrowed, down to the last poisha.')}
      footer={<>{t('Already have an account?')} <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">{t('Sign in')}</Link></>}
    >
      <form noValidate className="cascade space-y-5" onSubmit={handleSubmit(async (v) => {
        try { await signUp(v.email, v.password, v.full_name); nav('/', { replace: true }) } catch (e) { handleSubmitError(e, setError) }
      })}>
        <Field label={t('Full name')} htmlFor="name" error={errors.full_name?.message}>
          <Input id="name" autoComplete="name" autoFocus aria-invalid={!!errors.full_name} placeholder={t('e.g. Tariq Ahmed')} className={lineField} {...register('full_name')} />
        </Field>
        <Field label={t('Email')} htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} placeholder={t('you@example.com')} className={lineField} {...register('email')} />
        </Field>
        <Field label={t('Password')} htmlFor="password" error={errors.password?.message} hint={t('At least 8 characters.')}>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} placeholder={t('Choose a password')} className={cn(lineField, 'pr-10')} {...register('password')} />
        </Field>
        <Button type="submit" size="lg" className={ctaButton} loading={isSubmitting}>
          {t('Create account')}
        </Button>
      </form>
    </AuthShell>
  )
}
