import * as Dropdown from '@radix-ui/react-dropdown-menu'
import {
  ArrowDownLeft, ArrowUpRight, BarChart3, Bell, DatabaseBackup, HandCoins, LayoutDashboard, LogOut, Menu, MoreVertical,
  PanelLeftClose, PanelLeftOpen, Plus, ReceiptText, Search, Settings as SettingsIcon, UserPlus, Users, type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { HowlatMark } from '@/components/Logo'
import { LanguageToggle } from '@/components/LanguageToggle'
import { SunMoonIcon, ThemeToggle } from '@/components/ThemeToggle'
import { Avatar, Money } from '@/components/shared'
import { Badge, Button, Dialog } from '@/components/ui/primitives'
import { ActionsProvider, useActions } from '@/context/actions'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { cn } from '@/lib/utils'
import { api, ApiError } from '@/services/api'
import { useNotifications } from '@/services/queries'
import { formatDate } from '@/utils/format'
import { digits, t } from '@/i18n'

interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }
const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/people', label: 'People', icon: Users },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/money-given', label: 'Money Given', icon: ArrowUpRight },
  { to: '/money-received', label: 'Money Received', icon: ArrowDownLeft },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]
const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Dashboard'], [/^\/people\/.+/, 'Person'], [/^\/people/, 'People'], [/^\/transactions/, 'Transactions'],
  [/^\/money-given/, 'Money Given'], [/^\/money-received/, 'Money Received'], [/^\/reports/, 'Reports & Analytics'], [/^\/settings/, 'Settings'],
]
const titleFor = (path: string) => t(TITLES.find(([r]) => r.test(path))?.[1] ?? 'Howlat')

const iconBtn = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-background-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer'
const menuContent = 'z-50 min-w-[220px] animate-dropdown rounded-xl border border-border bg-card p-1 text-foreground shadow-pop'
const menuItem = 'flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none transition-colors data-[highlighted]:bg-surface'

export function AppLayout() {
  return (
    <ActionsProvider>
      <Shell />
    </ActionsProvider>
  )
}

const SIDEBAR_KEY = 'howlat.sidebar'

function Shell() {
  const { pathname } = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed' } catch { return false } })
  const toggleSidebar = useCallback(() => setCollapsed((c) => {
    try { localStorage.setItem(SIDEBAR_KEY, c ? 'expanded' : 'collapsed') } catch { /* ignore */ }
    return !c
  }), [])
  useEffect(() => { setMoreOpen(false); window.scrollTo(0, 0) }, [pathname])

  return (
    <div className={cn('min-h-dvh bg-background text-foreground transition-[padding] duration-300 ease-[cubic-bezier(0.65,0,0.25,1)]', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]')}>
      <aside
        aria-label={t('Sidebar')}
        data-collapsed={collapsed || undefined}
        className={cn(
          'ink fixed inset-y-0 left-0 z-30 hidden flex-col overflow-hidden border-r border-border bg-sidebar pb-4 pt-5 transition-[width,padding] duration-300 ease-[cubic-bezier(0.65,0,0.25,1)] lg:flex',
          collapsed ? 'w-[76px] px-3' : 'w-[248px] px-4',
        )}>
        <Link to="/" className="flex items-center gap-2.5 px-2" aria-label={t('Howlat home')}>
          <span className="shrink-0"><HowlatMark size={30} /></span>
          <span className={cn('overflow-hidden whitespace-nowrap text-[17px] font-semibold tracking-tight text-foreground transition-opacity duration-200', collapsed && 'w-0 opacity-0')}>Howlat</span>
        </Link>
        <SidebarNav collapsed={collapsed} pathname={pathname} />
        {collapsed ? <BackupButton /> : <BackupCard />}
        <UserRow collapsed={collapsed} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <TopBar title={titleFor(pathname)} onMenu={() => setMoreOpen(true)} collapsed={collapsed} onToggleSidebar={toggleSidebar} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-4">
          <div key={pathname} className="animate-page"><Outlet /></div>
        </main>
      </div>

      <BottomNav onMore={() => setMoreOpen(true)} />
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </div>
  )
}

/* ───────── Sidebar ───────── */

/** Main navigation. A single white pill glides to whichever item is active. */
function SidebarNav({ collapsed, pathname }: { collapsed: boolean; pathname: string }) {
  const navRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const placed = useRef(false)

  useLayoutEffect(() => {
    const nav = navRef.current, pill = pillRef.current
    if (!nav || !pill) return
    const place = () => {
      const active = nav.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!active) { pill.style.opacity = '0'; return }
      // First placement jumps; later ones glide.
      pill.style.transition = placed.current ? '' : 'none'
      pill.style.opacity = '1'
      pill.style.transform = `translateY(${active.offsetTop}px)`
      pill.style.height = `${active.offsetHeight}px`
      placed.current = true
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [pathname, collapsed])

  return (
    <nav ref={navRef} aria-label={t('Main')} className="relative mt-7 flex-1 space-y-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none]">
      <div
        ref={pillRef}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 rounded-lg border border-border bg-sidebar-active opacity-0 shadow-card transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.65,0,0.25,1)]"
      />
      {NAV.map((n) => <SidebarLink key={n.to} {...n} collapsed={collapsed} />)}
    </nav>
  )
}

function SidebarLink({ to, label, icon: Icon, end, collapsed }: NavItem & { collapsed: boolean }) {
  return (
    <NavLink to={to} end={end} title={collapsed ? label : undefined}
      className={({ isActive }) => cn(
        'group relative flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors duration-150',
        isActive ? 'font-medium text-sidebar-active-foreground' : 'text-sidebar-foreground hover:bg-background-secondary hover:text-foreground',
      )}>
      <Icon className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} aria-hidden />
      <span className={cn('truncate transition-opacity duration-200', collapsed && 'opacity-0')}>{t(label)}</span>
    </NavLink>
  )
}

/** Sidebar card offering the full JSON backup (same export as Settings). */
function useBackup() {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try { await api.download('/auth/export', {}, 'howlat-data-export.json'); toast.success(t('Backup downloaded')) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : t('Export failed')) }
    finally { setBusy(false) }
  }
  return { busy, run }
}

function BackupButton() {
  const { busy, run } = useBackup()
  return (
    <button type="button" onClick={run} disabled={busy} title={t('Download backup')} aria-label={t('Download backup')}
      className={cn(iconBtn, 'mx-auto mb-3 mt-4 h-10 w-10 border border-border bg-card shadow-card disabled:opacity-60')}>
      <DatabaseBackup className={cn('h-[18px] w-[18px]', busy && 'animate-pulse')} strokeWidth={1.75} />
    </button>
  )
}

function BackupCard() {
  const { busy, run } = useBackup()
  return (
    <div className="mb-3 mt-4 rounded-xl border border-primary/25 bg-gradient-to-br from-primary/20 via-card to-card p-4">
      <DatabaseBackup className="h-[18px] w-[18px] text-primary" strokeWidth={1.75} aria-hidden />
      <p className="mt-2.5 text-[13px] font-semibold text-foreground">{t('Back up your ledger')}</p>
      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{t('Download every person, loan and repayment as one JSON file.')}</p>
      <Button size="sm" className="mt-3 w-full" loading={busy} onClick={run}>{t('Download backup')}</Button>
    </div>
  )
}

function AccountMenu({ children, align, side }: { children: ReactNode; align: 'start' | 'end'; side?: 'top' | 'bottom' }) {
  const { user, logout } = useAuth()
  const { resolved, toggle } = useTheme()
  const nav = useNavigate()
  if (!user) return null
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{children}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align={align} side={side} sideOffset={8} className={menuContent}>
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-semibold text-foreground">{user.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <Dropdown.Separator className="my-1 h-px bg-border" />
          <Dropdown.Item className={menuItem} onSelect={() => nav('/settings')}>
            <SettingsIcon className="h-4 w-4" /> {t('Settings')}
          </Dropdown.Item>
          <Dropdown.Item className={menuItem} onSelect={(e) => toggle(e.target as Element)}>
            <SunMoonIcon dark={resolved === 'dark'} className="h-4 w-4" />
            {resolved === 'dark' ? t('Light theme') : t('Dark theme')}
          </Dropdown.Item>
          <Dropdown.Separator className="my-1 h-px bg-border" />
          <Dropdown.Item className={cn(menuItem, 'text-danger data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger')} onSelect={() => void logout()}>
            <LogOut className="h-4 w-4" /> {t('Log out')}
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

function UserRow({ collapsed }: { collapsed: boolean }) {
  const { user } = useAuth()
  if (!user) return null
  if (collapsed) {
    return (
      <AccountMenu align="start" side="top">
        <button type="button" aria-label={t('Account menu')} title={user.full_name} className="mx-auto rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
          <Avatar name={user.full_name} src={user.avatar_url} size={36} />
        </button>
      </AccountMenu>
    )
  }
  return (
    <div className="flex items-center gap-3 px-1">
      <Avatar name={user.full_name} src={user.avatar_url} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-foreground">{user.full_name}</p>
        <p className="truncate text-[12px] text-muted-foreground">{user.email}</p>
      </div>
      <AccountMenu align="start" side="top">
        <button type="button" aria-label={t('Account menu')} className={cn(iconBtn, 'h-8 w-8 text-muted-foreground')}>
          <MoreVertical className="h-4 w-4" />
        </button>
      </AccountMenu>
    </div>
  )
}

/* ───────── Top bar ───────── */

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function TopBar({ title, onMenu, collapsed, onToggleSidebar }: { title: string; onMenu: () => void; collapsed: boolean; onToggleSidebar: () => void }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const [q, setQ] = useState('')
  const [mobileSearch, setMobileSearch] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  // ⌘K / Ctrl+K jumps to search, as the hint in the field says.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (searchRef.current && searchRef.current.offsetParent !== null) searchRef.current.focus()
        else setMobileSearch(true)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    if (!term) return
    nav(`/transactions?search=${encodeURIComponent(term)}`)
    setMobileSearch(false)
    searchRef.current?.blur()
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-xl lg:border-transparent">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 sm:px-6 lg:h-16 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2 lg:hidden" aria-label={t('Howlat home')}>
          <HowlatMark size={28} />
          <span className="text-[16px] font-semibold tracking-tight">Howlat</span>
        </Link>
        <nav aria-label={t('Breadcrumb')} className="hidden items-center gap-2 text-[13px] text-muted-foreground lg:flex">
          <button type="button" onClick={onToggleSidebar} aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} aria-pressed={collapsed}
            title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} className={cn(iconBtn, '-ml-2 h-8 w-8 text-muted-foreground hover:text-foreground')}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} /> : <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />}
          </button>
          <span className="text-border-hover">/</span>
          <Link to="/" className="hover:text-foreground">Howlat</Link>
          <span className="text-border-hover">/</span>
          <span aria-current="page" className="font-medium text-foreground">{title}</span>
        </nav>

        <form onSubmit={submit} role="search" className="ml-auto hidden w-full max-w-[300px] md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('Search transactions, people…')}
              aria-label={t('Search')}
              className="h-9 w-full rounded-lg border border-border bg-card pl-9 pr-14 text-[13px] text-foreground shadow-card placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:outline-none"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">
              {isMac ? '⌘K' : t('Ctrl K')}
            </kbd>
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <button type="button" className={cn(iconBtn, 'md:hidden')} aria-label={t('Search')} onClick={() => setMobileSearch(true)}>
            <Search className="h-[18px] w-[18px]" />
          </button>
          <QuickAddMenu align="end">
            <Button size="sm" aria-label={t('Quick add transaction')} className="h-9 px-2.5 sm:px-3">
              <Plus className="h-4 w-4" /><span className="hidden sm:inline">{t('New record')}</span>
            </Button>
          </QuickAddMenu>
          <NotificationBell />
          <LanguageToggle />
          <ThemeToggle />
          {user && (
            <div className="hidden lg:block">
              <AccountMenu align="end">
                <button type="button" aria-label={t('Open account menu')} className="ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                  <Avatar name={user.full_name} src={user.avatar_url} size={34} />
                </button>
              </AccountMenu>
            </div>
          )}
          <button type="button" className={cn(iconBtn, 'lg:hidden')} aria-label={t('Open menu')} onClick={onMenu}>
            <Menu className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <Dialog open={mobileSearch} onOpenChange={setMobileSearch} title={t('Search')} description={t('Search by person, description, notes or reference')}>
        <form onSubmit={submit} className="flex gap-2">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Search…')}
            aria-label={t('Search term')}
            className="h-11 flex-1 rounded-lg border border-input bg-input-bg px-3.5 text-foreground placeholder:text-text-muted focus-visible:border-ring focus-visible:outline-none"
          />
          <Button type="submit" size="lg">{t('Go')}</Button>
        </form>
      </Dialog>
    </header>
  )
}

/** The "new record" menu behind the top-bar button. */
function QuickAddMenu({ children, align }: { children: ReactNode; align: 'start' | 'end' }) {
  const a = useActions()
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{children}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align={align} sideOffset={8} className={menuContent}>
          <Dropdown.Item className={menuItem} onSelect={() => a.newLoan('LENT')}>
            <ArrowUpRight className="h-4 w-4 text-warning" /> {t('Give money')}
          </Dropdown.Item>
          <Dropdown.Item className={menuItem} onSelect={() => a.newLoan('BORROWED')}>
            <ArrowDownLeft className="h-4 w-4 text-success" /> {t('Receive money')}
          </Dropdown.Item>
          <Dropdown.Item className={menuItem} onSelect={() => a.repay()}>
            <HandCoins className="h-4 w-4" /> {t('Record repayment')}
          </Dropdown.Item>
          <Dropdown.Separator className="my-1 h-px bg-border" />
          <Dropdown.Item className={menuItem} onSelect={() => a.addPerson()}>
            <UserPlus className="h-4 w-4 text-muted-foreground" /> {t('Add person')}
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

function NotificationBell() {
  const { data } = useNotifications()
  const nav = useNavigate()
  const count = data?.counts.total ?? 0
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button type="button" className={cn(iconBtn, 'bell-btn relative')} aria-label={count ? t('{count} reminders', { count }) : t('No reminders')}>
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {count > 0 && (
            <span className="badge-pop absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground ring-2 ring-background">
              {digits(count > 9 ? '9+' : count)}
            </span>
          )}
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={8} className={cn(menuContent, 'w-[min(92vw,380px)] overflow-hidden p-0')}>
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-semibold text-foreground">{t('Reminders')}</p>
            <p className="text-xs text-muted-foreground">{t('Based on expected dates you set. Private to your ledger.')}</p>
          </div>
          <div className="max-h-[60vh] divide-y divide-border overflow-y-auto">
            {!data?.items.length && (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                {t('You\'re all caught up. No upcoming or overdue repayments.')}
              </p>
            )}
            {data?.items.map((n) => (
              <Dropdown.Item
                key={n.transaction_id}
                onSelect={() => nav(`/people/${n.person_id}`)}
                className="flex cursor-pointer items-start gap-3 px-4 py-3 outline-none transition-colors data-[highlighted]:bg-surface">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-foreground">{n.person_name}</span>
                    <Badge tone={n.kind === 'OVERDUE' ? 'danger' : 'neutral'}>
                      {n.kind === 'OVERDUE' ? t('{days}d overdue', { days: n.days }) : n.days === 0 ? t('Due today') : t('Due in {days}d', { days: n.days })}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {n.direction === 'RECEIVABLE' ? t('Owes you') : t('You owe')} · {formatDate(n.expected_date)}{n.description ? ` · ${n.description}` : ''}
                  </p>
                </div>
                <Money value={n.outstanding} tone={n.direction === 'RECEIVABLE' ? 'receivable' : 'payable'} className="text-sm font-semibold" />
              </Dropdown.Item>
            ))}
          </div>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

/* ───────── Mobile ───────── */
function BottomNav({ onMore }: { onMore: () => void }) {
  const a = useActions()
  const item = (to: string, label: string, Icon: LucideIcon, end?: boolean) => (
    <NavLink to={to} end={end} className={({ isActive }) => cn(
      'flex flex-1 flex-col items-center gap-1 py-2 text-[11px] transition-colors',
      isActive ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground',
    )}>
      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />{t(label)}
    </NavLink>
  )
  return (
    <nav aria-label={t('Primary')} className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-md items-end px-1 pt-1">
        {item('/', 'Home', LayoutDashboard, true)}
        {item('/people', 'People', Users)}
        <div className="flex flex-1 justify-center">
          <button
            onClick={() => a.repay()}
            aria-label={t('Record repayment')}
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-glow ring-4 ring-background transition-transform cursor-pointer active:scale-95">
            <HandCoins className="h-5 w-5" />
          </button>
        </div>
        {item('/transactions', 'History', ReceiptText)}
        <button
          onClick={onMore}
          className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground cursor-pointer">
          <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden />{t('More')}
        </button>
      </div>
    </nav>
  )
}

function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { user, logout } = useAuth()
  const { resolved, toggle } = useTheme()
  const a = useActions()
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t('Menu')} description={user?.email}>
      <div className="space-y-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => onOpenChange(false)}
            className={({ isActive }) => cn(
              'flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[15px] transition-colors',
              isActive ? 'border-border bg-surface font-medium text-foreground' : 'border-transparent text-foreground hover:bg-surface',
            )}>
            <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden /> {t(label)}
          </NavLink>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <Button variant="secondary" onClick={() => { onOpenChange(false); a.newLoan('LENT') }}>
          <ArrowUpRight className="h-4 w-4 text-warning" /> {t('Give')}
        </Button>
        <Button variant="secondary" onClick={() => { onOpenChange(false); a.newLoan('BORROWED') }}>
          <ArrowDownLeft className="h-4 w-4 text-success" /> {t('Receive')}
        </Button>
      </div>
      <div className="mt-4 flex gap-2.5 border-t border-border pt-4">
        <Button variant="secondary" className="flex-1" onClick={(e) => toggle(e.currentTarget)} aria-label={resolved === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}>
          <SunMoonIcon dark={resolved === 'dark'} className="h-4 w-4" />
          <span>{resolved === 'dark' ? t('Light mode') : t('Dark mode')}</span>
        </Button>
        <Button variant="danger-ghost" className="flex-1" onClick={() => void logout()}>
          <LogOut className="h-4 w-4" /> {t('Log out')}
        </Button>
      </div>
    </Dialog>
  )
}
