import { useLanguage, type Lang } from '@/i18n'
import { cn } from '@/lib/utils'

const NEXT_LABEL: Record<Lang, { short: string; aria: string; lang: string }> = {
  // Each button names the language it switches TO, written in that language.
  en: { short: 'বাং', aria: 'বাংলায় দেখুন (Switch to Bangla)', lang: 'bn' },
  bn: { short: 'EN', aria: 'Switch to English (ইংরেজিতে দেখুন)', lang: 'en' },
}

/**
 * Switches the whole interface between English and Bangla. The choice is saved on this device.
 * - ghost / solid: a compact button for top bars, sized like the theme toggle.
 * - labelled: a two-option switch, "English | বাংলা", for settings and the landing page.
 */
export function LanguageToggle({ className, variant = 'ghost' }: { className?: string; variant?: 'ghost' | 'solid' | 'labelled' }) {
  const { lang, setLang, toggle } = useLanguage()

  if (variant === 'labelled') {
    return (
      <div role="radiogroup" aria-label="Language / ভাষা" className={cn('inline-flex rounded-xl border border-border bg-card p-1 shadow-card', className)}>
        {([['en', 'English'], ['bn', 'বাংলা']] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={lang === value}
            lang={value}
            onClick={() => setLang(value)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-[14px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              lang === value ? 'bg-primary text-primary-foreground shadow-card' : 'text-muted-foreground hover:text-foreground',
            )}>
            {label}
          </button>
        ))}
      </div>
    )
  }

  const next = NEXT_LABEL[lang]
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={next.aria}
      title={next.aria}
      lang={next.lang}
      className={cn(
        'flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-2 text-[13px] font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        variant === 'solid'
          ? 'h-10 min-w-10 rounded-full bg-foreground text-background hover:opacity-90 focus-visible:ring-offset-2'
          : 'text-foreground hover:bg-background-secondary',
        className,
      )}>
      {next.short}
    </button>
  )
}
