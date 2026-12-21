import { t } from '@/i18n'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Download, LogOut, Monitor, Moon, Sun, Trash2, Upload, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { handleSubmitError } from '@/components/forms/helpers'
import { Avatar, PageHeader } from '@/components/shared'
import { Button, Card, CardHeader, ConfirmDialog, Field, Input, PasswordInput, Select } from '@/components/ui/primitives'
import { useAuth } from '@/context/auth'
import { LanguageToggle } from '@/components/LanguageToggle'
import { useTheme, type Theme } from '@/context/theme'
import { cn } from '@/lib/utils'
import { api, ApiError } from '@/services/api'
import type { TokenOut, User } from '@/types'
import { formatMoney } from '@/utils/format'
import { passwordChangeSchema } from '@/utils/validation'

const CURRENCIES = [['BDT', 'Bangladeshi Taka (৳)'], ['USD', 'US Dollar ($)'], ['EUR', 'Euro (€)'], ['GBP', 'British Pound (£)'], ['INR', 'Indian Rupee (₹)']]
const profileSchema = z.object({ full_name: z.string().trim().min(1, 'Enter your name').max(120) })
const ALLOWED_AVATAR_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

/** Center-crops and scales an image file to a 256x256 data URL for compact, portable storage. */
async function resizeAvatarToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, WebP, or GIF image.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.')
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read the selected image.'))
      el.src = objectUrl
    })
    const targetSize = 256
    const canvas = document.createElement('canvas')
    canvas.width = targetSize
    canvas.height = targetSize
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Browser canvas is unavailable.')
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize)

    const webp = canvas.toDataURL('image/webp', 0.85)
    const out = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85)
    if (out.length > 650_000) {
      throw new Error('Compressed image is still too large. Please try a simpler image.')
    }
    return out
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function SettingsPage() {
  const { user, setUser, adoptToken, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const nav = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [delPw, setDelPw] = useState('')
  const [delBusy, setDelBusy] = useState(false)
  const [delErr, setDelErr] = useState('')

  const profile = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { full_name: user?.full_name ?? '' } })
  const pw = useForm<z.infer<typeof passwordChangeSchema>>({ resolver: zodResolver(passwordChangeSchema) })
  if (!user) return null

  const patchMe = async (body: Partial<Pick<User, 'full_name' | 'avatar_url' | 'currency' | 'theme'>>) => setUser(await api.patch<User>('/auth/me', body))

  const onAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setAvatarBusy(true)
    try {
      const dataUrl = await resizeAvatarToDataUrl(file)
      await patchMe({ avatar_url: dataUrl })
      toast.success(t('Profile picture updated'))
    } catch (err) {
      toast.error(err instanceof ApiError || err instanceof Error ? t(err.message) : t('Could not update profile picture'))
    } finally {
      setAvatarBusy(false)
    }
  }

  const removeAvatar = async () => {
    setAvatarBusy(true)
    try {
      await patchMe({ avatar_url: null })
      toast.success(t('Profile picture removed'))
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('Could not remove profile picture'))
    } finally {
      setAvatarBusy(false)
    }
  }

  const pickTheme = (t: Theme, from?: Element) => { setTheme(t, from); patchMe({ theme: t }).catch(() => { /* local preference still applies */ }) }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title={t('Settings')} subtitle={t('Manage your profile, preferences and security.')} />

      <Card>
        <CardHeader title={t('Profile Information')} subtitle={user.email} />
        <form noValidate className="space-y-4 p-4 sm:p-5" onSubmit={profile.handleSubmit(async (v) => {
          try { await patchMe({ full_name: v.full_name.trim() }); toast.success(t('Profile updated')) } catch (e) { handleSubmitError(e, profile.setError) }
        })}>
          <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:opacity-60"
                aria-label={t('Change profile picture')}
              >
                <Avatar name={user.full_name} src={user.avatar_url} size={60} />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card transition-transform group-hover:scale-105">
                  <Camera className="h-3.5 w-3.5" />
                </span>
              </button>
              <div>
                <p className="text-sm font-semibold text-foreground">{t('Profile Picture')}</p>
                <p className="text-xs text-muted-foreground">{t('PNG, JPEG, WebP or GIF up to 5 MB. Cropped to 256×256.')}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={onAvatarSelected}
              />
              <Button type="button" variant="secondary" size="sm" loading={avatarBusy} onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-3.5 w-3.5 text-primary" /> {t('Upload photo')}
              </Button>
              {user.avatar_url && (
                <Button type="button" variant="ghost" size="sm" disabled={avatarBusy} onClick={removeAvatar}>
                  <X className="h-3.5 w-3.5" /> {t('Remove')}
                </Button>
              )}
            </div>
          </div>

          <Field label={t('Full name')} htmlFor="s-name" error={profile.formState.errors.full_name?.message}>
            <Input id="s-name" {...profile.register('full_name')} />
          </Field>
          <Button type="submit" loading={profile.formState.isSubmitting}>{t('Save profile')}</Button>
        </form>
      </Card>

      <Card>
        <CardHeader title={t('Ledger Preferences')} subtitle={t('Display currency, language and application theme.')} />
        <div className="space-y-5 p-4 sm:p-5">
          <Field
            label={t('Default Currency')}
            htmlFor="s-cur"
            hint={t('Preview: {a} · {b}. Amounts are stored with exact numeric precision.', { a: formatMoney('1000000', user.currency), b: formatMoney('1234.5', user.currency, { alwaysDecimals: true }) })}
          >
            <Select id="s-cur" value={user.currency} onChange={async (e) => { try { await patchMe({ currency: e.target.value as User['currency'] }); toast.success(t('Currency updated')) } catch (er) { toast.error(er instanceof ApiError ? er.message : 'Could not save') } }}>
              {CURRENCIES.map(([c, l]) => <option key={c} value={c}>{t(l)}</option>)}
            </Select>
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-medium text-foreground">{t('Language')}</p>
            <LanguageToggle variant="labelled" />
            <p className="mt-2 text-[12px] text-muted-foreground">{t('Menus, labels, numbers and dates. Names and notes you type are not changed.')}</p>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-foreground">{t('Theme Mode')}</p>
            <div role="radiogroup" aria-label={t('Theme')} className="grid grid-cols-3 gap-2.5">
              {([['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]] as const).map(([v, label, Icon]) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={theme === v}
                  onClick={(e) => pickTheme(v, e.currentTarget)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border p-3.5 text-sm font-medium transition-colors duration-150 cursor-pointer',
                    theme === v
                      ? 'border-foreground bg-surface text-foreground'
                      : 'border-transparent bg-input-bg text-muted-foreground hover:border-input hover:text-foreground',
                  )}>
                  <Icon className={cn('h-4 w-4', theme === v ? 'text-foreground' : 'text-muted-foreground')} />
                  <span>{t(label)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={t('Security & Password')} subtitle={t('You will be signed out on all other active devices.')} />
        <form noValidate className="space-y-4 p-4 sm:p-5" onSubmit={pw.handleSubmit(async (v) => {
          try {
            adoptToken(await api.post<TokenOut>('/auth/change-password', { current_password: v.current_password, new_password: v.new_password }))
            pw.reset(); toast.success(t('Password changed'))
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) pw.setError('current_password', { message: e.message }); else handleSubmitError(e, pw.setError)
          }
        })}>
          <Field label={t('Current password')} htmlFor="pw-cur" error={pw.formState.errors.current_password?.message}><PasswordInput id="pw-cur" autoComplete="current-password" {...pw.register('current_password')} /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('New password')} htmlFor="pw-new" error={pw.formState.errors.new_password?.message} hint={t('At least 8 characters.')}><PasswordInput id="pw-new" autoComplete="new-password" {...pw.register('new_password')} /></Field>
            <Field label={t('Confirm new password')} htmlFor="pw-conf" error={pw.formState.errors.confirm?.message}><PasswordInput id="pw-conf" autoComplete="new-password" {...pw.register('confirm')} /></Field>
          </div>
          <Button type="submit" loading={pw.formState.isSubmitting}>{t('Update password')}</Button>
        </form>
      </Card>

      <Card>
        <CardHeader title={t('Data Management')} subtitle={t('Export or terminate your account.')} />
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('Download your complete private ledger — including people, loans, repayments, and the audit trail — as a standalone JSON backup.')}
            </p>
            <Button variant="secondary" className="shrink-0" loading={exporting} onClick={async () => {
              setExporting(true)
              try { await api.download('/auth/export', {}, 'howlat-data-export.json'); toast.success(t('Export downloaded')) } catch (e) { toast.error(e instanceof ApiError ? e.message : 'Export failed') } finally { setExporting(false) }
            }}>
              <Download className="h-4 w-4 text-primary" /> {t('Export data')}
            </Button>
          </div>
          <div className="border-t border-border pt-4">
            <Button variant="secondary" onClick={() => void logout()} className="text-muted-foreground hover:text-foreground">
              <LogOut className="h-4 w-4" /> {t('Log out of this device')}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="border border-danger/25">
        <CardHeader title={t('Danger Zone')} subtitle={t('Permanently delete your account and all financial history.')} />
        <div className="p-4 sm:p-5">
          <Button variant="danger" onClick={() => { setDelPw(''); setDelErr(''); setDelOpen(true) }}>
            <Trash2 className="h-4 w-4" /> {t('Delete my account')}
          </Button>
        </div>
      </Card>

      <ConfirmDialog open={delOpen} onOpenChange={setDelOpen} title={t('Delete your account?')} confirmLabel={t('Delete everything')} loading={delBusy}
        description={<div className="space-y-3.5"><p>{t('All people, transactions, repayments and history will be erased permanently. This action cannot be reversed.')}</p>
          <Field label={t('Enter your password to confirm')} htmlFor="del-pw" error={delErr}><PasswordInput id="del-pw" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" /></Field></div>}
        onConfirm={async () => {
          if (!delPw) { setDelErr(t('Enter your password')); return }
          setDelBusy(true); setDelErr('')
          try { await api.post('/auth/delete-account', { password: delPw }); toast.success(t('Account deleted')); await logout(); nav('/login', { replace: true }) }
          catch (e) { setDelErr(e instanceof ApiError ? e.message : t('Could not delete the account')) } finally { setDelBusy(false) }
        }} />
    </div>
  )
}
