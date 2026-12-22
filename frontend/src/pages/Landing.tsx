import { digits, getLang, t } from '@/i18n'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import {
  ArrowLeftRight, ArrowRight, BellRing, CheckCircle2, FileSpreadsheet, HandCoins, Languages, Menu, ShieldCheck, Sparkles,
  UserPlus, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { HowlatLogo } from '@/components/Logo'
import { LanguageToggle } from '@/components/LanguageToggle'
import { useForceLightTheme } from '@/context/theme'
import { Button } from '@/components/ui/primitives'
import { useAuth } from '@/context/auth'
import { cn } from '@/lib/utils'

const SECTIONS = [
  { id: 'top', label: 'Overview' },
  { id: 'features', label: 'Features' },
  { id: 'language', label: 'বাংলা' },
  { id: 'how', label: 'How it works' },
] as const

/** Scroll to an in-page section without changing the route. */
function jump(e: MouseEvent, id: string) {
  e.preventDefault()
  const el = document.getElementById(id)
  if (!el) return
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
}

/**
 * The browser paints the area past the page edges (the rubber-band "overscroll" on touchpads and
 * phones) and the see-through scrollbar track with the <html> background. The landing page opens
 * on a dark hero and continues in light sections, so that background is dark while the hero fills
 * the top of the screen and light once it has scrolled away, instead of always light.
 */
function useInkCanvas() {
  useEffect(() => {
    const html = document.documentElement
    const update = () => {
      const hero = document.getElementById('top')
      html.classList.toggle('landing-canvas-light', !!hero && window.scrollY > hero.offsetHeight / 2)
    }
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', '#050A08') // the phone's browser bar matches the dark header
    html.classList.add('landing-canvas')
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      html.classList.remove('landing-canvas', 'landing-canvas-light')
      meta?.setAttribute('content', html.classList.contains('dark') ? '#070D0B' : '#EDF3F0')
    }
  }, [])
}

/** Fades sections in as they scroll into view. Everything is visible at once without IntersectionObserver or with reduced motion. */
function useReveal() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-reveal]') ?? [])
    if (!('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach((n) => n.classList.add('is-visible'))
      return
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target) } })
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 })
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])
  return root
}

export function LandingPage() {
  const { user } = useAuth()
  const root = useReveal()
  useForceLightTheme()
  useInkCanvas()
  const primary = user
    ? { to: '/', label: 'Open your ledger' }
    : { to: '/register', label: 'Get started free' }

  return (
    <div ref={root} className="min-h-dvh bg-background text-foreground">
      <Header signedIn={!!user} />

      {/* ───────── Hero ───────── */}
      <section id="top" className="ink relative -mt-16 flex min-h-svh flex-col justify-center overflow-hidden pt-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute right-[-120px] top-[-80px] h-[520px] w-[520px] rounded-full bg-chart-lent/10 blur-3xl" />
          <div className="hero-grid absolute inset-0" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
          <div className="cascade">
            <div className="flex flex-wrap gap-2">
              <Chip tone="primary"><Sparkles className="h-3.5 w-3.5" /> {t('Private money ledger')}</Chip>
              <Chip>{t('Built for ৳ · lakh & crore')}</Chip>
            </div>
            <h1 className="mt-6 text-[40px] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-[56px] lg:text-[62px]">
              {t('Every taka you lend,')} <span className="text-muted-foreground">{t('finally')}</span> {t('remembered.')}
            </h1>
            <p lang={getLang() === 'bn' ? 'en' : 'bn'} className="mt-4 text-[19px] font-semibold text-primary sm:text-[21px]">
              {getLang() === 'bn' ? 'Every taka lent and borrowed, in one place.' : 'ধার দেওয়া আর নেওয়ার প্রতিটি টাকার হিসাব, এক জায়গায়।'}
            </p>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
              {t('Howlat replaces the paper')} <span className="font-semibold text-foreground">{t('khata')}</span> {t('and the scattered phone notes. Record money you give and receive, log every partial repayment, and always know who owes whom, down to the last poisha.')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6 text-[15px]">
                <Link to={primary.to}>{t(primary.label)} <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              {!user && (
                <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-[15px]">
                  <Link to="/login">{t('I already have an account')}</Link>
                </Button>
              )}
            </div>
            <p className="mt-5 flex items-center gap-2 text-[13px] text-muted-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> {t('Your ledger is private to your account. No ads, no sharing.')}
            </p>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* ───────── Features ───────── */}
      <section id="features" className="scroll-mt-20 px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHead eyebrow={t('Features')} title={t('Everything a lending notebook should have done for you')} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} delay={i} />)}
          </div>
        </div>
      </section>

      {/* ───────── Language ───────── */}
      <section id="language" className="scroll-mt-20 bg-background-secondary/70 px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div data-reveal>
            <SectionHead align="left" eyebrow={t('English or বাংলা')} title={t('Your ledger, in your language')} />
            <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-muted-foreground">
              {t('Switch the whole app between English and Bangla with one tap: menus, buttons, reports, reminders and even the numbers and dates. Your names and notes stay exactly as you wrote them.')}
            </p>
            <ul className="mt-6 space-y-2.5 text-[15px]">
              {['Every screen, from sign-in to reports', 'Bangla numerals and month names', 'Your choice is remembered on this device'].map((item) => (
                <li key={item} className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {t(item)}</li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-3">
              <LanguageToggle variant="labelled" />
              <span className="text-[13px] text-muted-foreground">{t('Try it now: this page switches too.')}</span>
            </div>
          </div>

          <div data-reveal className="reveal-delay-1">
            <div aria-hidden className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SAMPLE_CARDS.map((c) => (
                <div key={c.lang} className="rounded-2xl border border-border bg-card p-5 shadow-elevated">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">{c.lang}</span>
                    <span className="text-[11px] text-muted-foreground">{c.date}</span>
                  </div>
                  <p className="mt-4 text-[13px] text-muted-foreground">{c.label}</p>
                  <p className="mt-1 text-[26px] font-extrabold tracking-tight text-primary">{c.amount}</p>
                  <p className="mt-1 text-[12px] text-muted-foreground">{c.sub}</p>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface"><div className="h-full w-[62%] rounded-full bg-gradient-to-r from-chart-received-2 to-primary" /></div>
                  <p className="mt-2 text-right text-[11px] text-muted-foreground">{c.repaid}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section id="how" className="scroll-mt-20 px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHead eyebrow={t('How it works')} title={t('Three steps, then it keeps itself up to date')} />
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal className={cn('relative rounded-2xl border border-border bg-card p-6 shadow-card', `reveal-delay-${i}`)}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-[15px] font-bold text-primary-foreground shadow-glow">{i + 1}</span>
                <h3 className="mt-5 text-[17px] font-semibold">{t(s.title)}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Closing call to action ───────── */}
      <section className="px-5 pb-20 sm:px-8">
        <div data-reveal className="ink relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-border px-6 py-14 text-center sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-primary/25 blur-3xl" />
          <p lang="bn" className="relative text-[15px] font-semibold text-primary">আপনার ডিজিটাল হালখাতা</p>
          <h2 className="relative mx-auto mt-3 max-w-2xl text-[30px] font-extrabold leading-tight tracking-tight sm:text-[40px]">
            {t('Stop wondering who still owes you.')}
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-[16px] text-muted-foreground">{t('Set up takes a minute. Your first entry takes ten seconds.')}</p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-[15px]"><Link to={primary.to}>{t(primary.label)} <ArrowRight className="h-4 w-4" /></Link></Button>
            {!user && <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-[15px]"><Link to="/login">{t('Sign in')}</Link></Button>}
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-[13px] text-muted-foreground sm:flex-row">
          <HowlatLogo size={28} tagline={null} />
          <p>{t('Private by design · Partial repayments · Built for ৳')}</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-foreground">{t('Sign in')}</Link>
            <Link to="/register" className="hover:text-foreground">{t('Create account')}</Link>
          </div>
        </div>
        <p className="mx-auto mt-6 max-w-6xl text-center text-[12px] text-muted-foreground">
          © 2026 NOCTECH LABS · Released under the MIT License
        </p>
      </footer>
    </div>
  )
}

/* ───────── Header ───────── */

function Header({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="ink sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
        <Link to="/welcome" aria-label={t('Howlat home')} onClick={(e) => jump(e, 'top')}><HowlatLogo size={32} tagline={null} /></Link>
        <nav aria-label={t('Sections')} className="mx-auto hidden items-center gap-1 rounded-xl border border-border bg-card/60 p-1 md:flex">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} onClick={(e) => jump(e, s.id)}
              className="rounded-lg px-3.5 py-1.5 text-[14px] text-muted-foreground transition-colors hover:bg-surface hover:text-foreground">
              {t(s.label)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <LanguageToggle />
          {!signedIn && <Link to="/login" className="hidden rounded-lg px-3 py-2 text-[14px] font-medium text-foreground transition-colors hover:bg-surface sm:block">{t('Sign in')}</Link>}
          <Button asChild size="sm" className="h-9 px-3.5">
            <Link to={signedIn ? '/' : '/register'}>{signedIn ? t('Open ledger') : t('Get started')}</Link>
          </Button>
          <Dropdown.Root>
            <Dropdown.Trigger asChild>
              <button type="button" aria-label={t('Open sections menu')} className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-surface md:hidden cursor-pointer">
                <Menu className="h-[18px] w-[18px]" />
              </button>
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content align="end" sideOffset={8} className="ink z-50 min-w-[200px] animate-dropdown rounded-xl border border-border bg-card p-1 shadow-pop">
                {SECTIONS.map((s) => (
                  <Dropdown.Item key={s.id} onSelect={() => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' })}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface">
                    {t(s.label)}
                  </Dropdown.Item>
                ))}
                {!signedIn && (
                  <Dropdown.Item asChild className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface">
                    <Link to="/login">{t('Sign in')}</Link>
                  </Dropdown.Item>
                )}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </div>
      </div>
    </header>
  )
}

/* ───────── Pieces ───────── */

function Chip({ children, tone }: { children: ReactNode; tone?: 'primary' }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium',
      tone === 'primary' ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-card/60 text-foreground',
    )}>{children}</span>
  )
}

function SectionHead({ eyebrow, title, align = 'center' }: { eyebrow: string; title: string; align?: 'center' | 'left' }) {
  return (
    <div data-reveal className={align === 'center' ? 'mx-auto max-w-2xl text-center' : ''}>
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-primary">{eyebrow}</p>
      <h2 className="mt-3 text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">{title}</h2>
    </div>
  )
}

interface Feature { icon: LucideIcon; title: string; body: string; color: string }
const FEATURES: Feature[] = [
  { icon: ArrowLeftRight, title: 'Both directions', body: 'Money you lend and money you borrow live side by side, so the net position is always one glance away.', color: 'var(--chart-lent)' },
  { icon: HandCoins, title: 'Partial repayments', body: 'Log ৳500 today and ৳2,000 next week. Each loan keeps its own repayment history and remaining balance.', color: 'var(--chart-received)' },
  { icon: BellRing, title: 'Gentle reminders', body: 'Set an expected date and Howlat flags what is due soon or overdue, before it becomes awkward.', color: 'var(--chart-borrowed)' },
  { icon: FileSpreadsheet, title: 'Reports & exports', body: 'Monthly and yearly summaries, person-wise balances, and exports to PDF, Excel or CSV.', color: 'var(--chart-activity)' },
  { icon: ShieldCheck, title: 'Private by design', body: 'Every record belongs to your account and every request is checked against it. Nobody else can see your ledger.', color: 'var(--primary)' },
  { icon: Languages, title: 'English or বাংলা', body: 'Use the whole app in Bangla, with Bangla numerals and dates, or in English. Switch any time.', color: 'var(--chart-returned)' },
]

function FeatureCard({ icon: Icon, title, body, color, delay }: Feature & { delay: number }) {
  return (
    <div data-reveal className={cn('group rounded-2xl border border-border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-border-hover hover:shadow-elevated', `reveal-delay-${delay % 3}`)}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
        style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-5 text-[17px] font-semibold">{t(title)}</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{t(body)}</p>
    </div>
  )
}

const STEPS = [
  { title: 'Add the people', body: 'Friends, family, a shopkeeper. Just a name is enough; phone and notes are optional.' },
  { title: 'Record money given or received', body: 'Amount, date and an optional expected repayment date. It takes about ten seconds.' },
  { title: 'Log repayments as they come', body: 'Balances, reminders and reports update on their own. Nothing to add up by hand.' },
]

/** The same sample figure, shown in both languages (always both, whatever the current language). */
const SAMPLE_CARDS = [
  { lang: 'English', date: '21 Dec 2026', label: 'Owed to you', amount: '৳1,25,000', sub: '3 open · owed to you', repaid: '62% repaid' },
  { lang: 'বাংলা', date: '২১ ডিসে ২০২৬', label: 'আপনি পাবেন', amount: '৳১,২৫,০০০', sub: '৩টি খোলা · আপনি পাবেন', repaid: '৬২% পরিশোধিত' },
]

/* ───────── Hero illustration ───────── */

/* A sample page of a traditional red-bound halkhata, always written in Bangla. */
const KHATA_ROWS = [
  { date: '২ ডিসে', name: 'রহিম উদ্দিন', gave: '১০,০০০', got: '৪,০০০', state: 'due', left: '৬,০০০' },
  { date: '৫ ডিসে', name: 'সাদিয়া রহমান', gave: '', got: '২৫,০০০', state: 'owe', left: '২৫,০০০' },
  { date: '৯ ডিসে', name: 'করিম হোসেন', gave: '৫,০০০', got: '৫,০০০', state: 'paid', left: '' },
  { date: '১২ ডিসে', name: 'ফাহিম চৌধুরী', gave: '২২,০০০', got: '', state: 'due', left: '২২,০০০' },
  { date: '১৪ ডিসে', name: 'তানিয়া আক্তার', gave: '৮,০০০', got: '৮,০০০', state: 'paid', left: '' },
  { date: '১৮ ডিসে', name: 'নুসরাত জাহান', gave: '৩,৫০০', got: '', state: 'late', left: '৩,৫০০' },
  { date: '২০ ডিসে', name: 'আরিফ হাসান', gave: '১২,০০০', got: '৬,০০০', state: 'due', left: '৬,০০০' },
  { date: '২২ ডিসে', name: 'মিজান স্টোর', gave: '', got: '১,৫০০', state: 'owe', left: '১,৫০০' },
] as const

const KHATA_STATE = {
  due: { label: 'বাকি', className: 'text-[#1F3F8F]' },
  owe: { label: 'দেনা', className: 'text-[#B45309]' },
  late: { label: 'মেয়াদ পার', className: 'text-[#B91C1C]' },
  paid: { label: 'শোধ', className: '' },
} as const

const KHATA_COLS = 'grid-cols-[1fr_52px_52px_58px] sm:grid-cols-[46px_1fr_58px_58px_64px]'

function HeroVisual() {
  const pct = 62
  const C = Math.PI * 54 // length of the half-circle gauge (radius 54)
  return (
    <div aria-hidden className="relative mx-auto h-[600px] w-full max-w-[540px] sm:h-[610px]">
      {/* the red-bound khata */}
      <div className="hero-paper absolute left-0 top-3 w-[96%] sm:w-[94%]">
        <div className="khata-book overflow-hidden rounded-xl shadow-pop">
          {/* cloth cover band */}
          <div className="khata-cover relative flex items-end justify-between px-5 pb-3 pt-4 sm:px-6">
            <div lang="bn">
              <p className="text-[19px] font-bold leading-tight text-[#FCE9C0]">ধারের খাতা</p>
              <p className="mt-0.5 text-[11px] text-[#F5CF8A]/80">ডিসেম্বর ২০২৬ · পৃষ্ঠা ১২ · {t('Loan book · sample page')}</p>
            </div>
          </div>

          {/* ruled page */}
          <div className="khata-paper relative px-4 pb-3 pt-2 sm:pl-9 sm:pr-5">
            <span className="khata-ribbon" />
            <div lang="bn" className={cn('grid gap-x-2 border-b-2 border-[#C9B48A] pb-1.5 pt-1 text-[11px] font-semibold text-[#8A7A5C]', KHATA_COLS)}>
              <span className="hidden sm:block">তারিখ</span><span>নাম</span>
              <span className="text-right">দিলাম</span><span className="text-right">পেলাম</span><span className="text-right">অবস্থা</span>
            </div>
            {KHATA_ROWS.map((r, i) => (
              <div key={r.name} lang="bn"
                className={cn('khata-row grid items-center gap-x-2 border-b border-[#E6DABD] py-[7px] text-[13px] text-[#3A3121]', KHATA_COLS)}
                style={{ animationDelay: `${0.8 + i * 0.14}s` }}>
                <span className="hidden text-[11.5px] text-[#8A7A5C] sm:block">{r.date}</span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn('khata-initial', `khata-${r.state}`)}>{r.name.charAt(0)}</span>
                  <span className="truncate">{r.name}</span>
                </span>
                <span className="khata-ink text-right tabular">{r.gave || '—'}</span>
                <span className="khata-ink-green text-right tabular">{r.got || '—'}</span>
                <span className="flex justify-end">
                  {r.state === 'paid'
                    ? <span className="khata-stamp" style={{ animationDelay: `${1.9 + i * 0.14}s` }}>শোধ</span>
                    : <span className={cn('text-right text-[11.5px] font-semibold leading-tight', KHATA_STATE[r.state].className)}>
                        {r.left}<span className="block text-[10px] font-medium opacity-75">{KHATA_STATE[r.state].label}</span>
                      </span>}
                </span>
              </div>
            ))}
            <div lang="bn" className={cn('khata-total grid gap-x-2 pt-2 text-[13px] font-bold text-[#2B2418]', KHATA_COLS)}>
              <span className="hidden sm:block" /><span>মোট</span>
              <span className="text-right tabular">৬০,৫০০</span><span className="text-right tabular">৪৯,৫০০</span>
              <span className="text-right tabular text-[#1F3F8F]">১১,০০০</span>
            </div>
            <div className="scan-line" />
          </div>
        </div>
      </div>

      {/* digital summary strip */}
      <div className="ink hero-card absolute inset-x-0 bottom-0 flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-pop sm:left-auto sm:w-[330px] sm:gap-4">
        <div className="relative h-[54px] w-[90px] shrink-0 sm:h-[62px] sm:w-[104px]">
          <svg viewBox="0 0 128 70" className="h-full w-full">
            <path d="M10 64 A54 54 0 0 1 118 64" fill="none" stroke="var(--surface)" strokeWidth="10" strokeLinecap="round" />
            <path d="M10 64 A54 54 0 0 1 118 64" fill="none" stroke="url(#heroGauge)" strokeWidth="10" strokeLinecap="round"
              className="gauge-arc" style={{ strokeDasharray: C, ['--gauge-from' as string]: `${C}`, ['--gauge-to' as string]: `${C * (1 - pct / 100)}` }} />
            <defs>
              <linearGradient id="heroGauge" x1="0" x2="1"><stop offset="0" stopColor="var(--chart-received-2)" /><stop offset="1" stopColor="var(--primary)" /></linearGradient>
            </defs>
          </svg>
          <p className="absolute inset-x-0 bottom-0 text-center text-[19px] font-extrabold sm:text-[21px] leading-none tracking-tight">{digits(pct)}%</p>
        </div>
        <div className="min-w-0 flex-1 text-[12px]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('Repaid so far')}</span>
            <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-primary">{t('Sample')}</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div><p className="text-muted-foreground">{t('Owed to you')}</p><p className="mt-0.5 whitespace-nowrap text-[14px] font-semibold text-primary">{digits('৳ 1,25,000')}</p></div>
            <div><p className="text-muted-foreground">{t('Due this week')}</p><p className="mt-0.5 text-[14px] font-semibold">{t('3 people')}</p></div>
          </div>
        </div>
      </div>

      {/* little notification */}
      <div className="ink hero-toast absolute right-2 top-0 hidden items-center gap-2.5 rounded-xl border border-border bg-card/95 px-3.5 py-2.5 shadow-elevated sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary"><UserPlus className="h-3.5 w-3.5" /></span>
        <span className="text-[12px]"><span className="font-semibold">{t('Rahim')}</span> {t('repaid ৳4,000')}</span>
      </div>
    </div>
  )
}
