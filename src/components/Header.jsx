import { useEffect, useRef, useState } from 'react'
import { Sparkles, Trash2, Check, KeyRound } from 'lucide-react'

export function Header({
  t,
  lang,
  onToggleLang,
  onLoadSample,
  onClear,
  onOpenAiSettings,
  hasByok,
  hasTasks,
}) {
  const [confirming, setConfirming] = useState(false)
  const timer = useRef(null)

  const handleClear = () => {
    if (!confirming) {
      setConfirming(true)
      timer.current = setTimeout(() => setConfirming(false), 3000)
      return
    }
    if (timer.current) clearTimeout(timer.current)
    setConfirming(false)
    onClear()
  }

  useEffect(() => () => timer.current && clearTimeout(timer.current), [])

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-fog/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-card/90" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[17px] font-semibold tracking-tight text-ink">
              {t('app.name')}
            </div>
            <div className="hidden truncate text-[13px] text-mut sm:block">
              {t('app.tagline')}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenAiSettings}
            className={
              'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition ' +
              (hasByok
                ? 'border-brand/35 bg-brand-soft/80 text-brand-deep'
                : 'border-line bg-card text-ink-soft hover:border-brand/35 hover:text-ink')
            }
          >
            <KeyRound size={14} className={hasByok ? 'text-brand' : 'text-mut'} />
            <span className="hidden sm:inline">{t('header.aiSettings')}</span>
            {hasByok && (
              <span className="h-1.5 w-1.5 rounded-full bg-brand" title={t('header.aiByokBadge')} />
            )}
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-soft transition hover:bg-line/70"
          >
            <Sparkles size={15} className="text-mb" />
            <span className="hidden sm:inline">{t('header.loadSample')}</span>
          </button>

          {hasTasks && (
            <button
              type="button"
              onClick={handleClear}
              className={
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition ' +
                (confirming ? 'bg-danger text-white' : 'text-ink-soft hover:bg-line/70')
              }
            >
              {confirming ? <Check size={15} /> : <Trash2 size={15} />}
              <span className="hidden sm:inline">
                {confirming ? t('header.clearConfirm') : t('header.clear')}
              </span>
            </button>
          )}

          <div className="ml-1 flex items-center rounded-full bg-line/70 p-0.5 text-[13px] font-semibold">
            <button
              type="button"
              onClick={() => onToggleLang('cn')}
              className={
                'rounded-full px-2.5 py-1 transition ' +
                (lang === 'cn' ? 'bg-card text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'text-mut')
              }
            >
              中
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              className={
                'rounded-full px-2.5 py-1 transition ' +
                (lang === 'en' ? 'bg-card text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'text-mut')
              }
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
