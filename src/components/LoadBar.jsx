import { Minus, Plus, SlidersHorizontal, CalendarClock } from 'lucide-react'
import { fmtMinutes } from '../lib/format'
import { STRATEGIES } from '../lib/decompose'

const META = {
  easy: { color: 'text-brand-deep', bar: 'bg-brand', chip: 'bg-brand-soft' },
  tight: { color: 'text-warn', bar: 'bg-warn', chip: 'bg-warn-soft' },
  overload: { color: 'text-danger', bar: 'bg-danger', chip: 'bg-danger-soft' },
}

export function LoadBar({
  t,
  lang,
  stats,
  level,
  dailyMinutes,
  strategy,
  onDailyChange,
  onStrategyChange,
  onDeferAllToday,
}) {
  const cap = Math.max(1, dailyMinutes)
  const pct = Math.min(100, Math.round((stats.planned / cap) * 100))
  const meta = META[level] || META.easy
  const dailyHours = dailyMinutes / 60
  const target = Math.min(12, Math.ceil((stats.planned / 60) * 2) / 2)

  const change = (delta) => {
    const next = Math.min(12, Math.max(0.5, Math.round((dailyHours + delta) * 2) / 2))
    onDailyChange(next)
  }

  return (
    <section className="notes-card mb-6 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-[16px] font-semibold text-ink">{t('load.title')}</span>
          <span
            className={
              'rounded-full px-2.5 py-0.5 text-[13px] font-semibold ' + meta.chip + ' ' + meta.color
            }
          >
            {t('load.' + level)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-fog px-1.5 py-1 text-[13px] border border-line">
          <button
            type="button"
            aria-label="decrease daily hours"
            onClick={() => change(-0.5)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-card text-ink-soft transition hover:text-ink border border-line/70"
          >
            <Minus size={14} />
          </button>
          <span className="px-2 font-semibold text-ink">
            {t('load.daily')} {dailyHours}
            {t('form.hours')}
          </span>
          <button
            type="button"
            aria-label="increase daily hours"
            onClick={() => change(0.5)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-card text-ink-soft transition hover:text-ink border border-line/70"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-line/70">
        <div
          className={'h-full rounded-full transition-all duration-500 ' + meta.bar}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[14px] text-ink-soft">
          <span>
            {t('load.need')} <b className="font-semibold text-ink">{fmtMinutes(stats.planned, lang)}</b>
          </span>
          <span>
            {t('load.done')} <b className="font-semibold text-brand-deep">{fmtMinutes(stats.done, lang)}</b>
          </span>
          <span>
            {t('load.remain')} <b className="font-semibold text-ink">{fmtMinutes(stats.remaining, lang)}</b>
          </span>
          <span className="text-mut">
            {t('load.daily')} {fmtMinutes(cap, lang)}
          </span>
        </div>

        {stats.remaining > 0 && (
          <button
            type="button"
            onClick={onDeferAllToday}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-fog px-3 py-1.5 text-[13px] font-medium text-ink-soft transition hover:border-brand/40 hover:bg-brand-soft/60 hover:text-brand-deep"
          >
            <CalendarClock size={14} />
            {t('load.deferAll')}
          </button>
        )}
      </div>

      {/* 智能排期算法切换条 */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-line/70 pt-4">
        <div className="flex items-center gap-2 text-[13px] text-mut">
          <SlidersHorizontal size={14} />
          <span className="font-medium text-ink-soft">{t('strategy.label')}</span>
          <span className="hidden text-mut md:inline">· {t('strategy.' + strategy + '.hint')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-full bg-fog p-1 border border-line/80">
          {STRATEGIES.map((s) => {
            const active = strategy === s
            return (
              <button
                key={s}
                type="button"
                onClick={() => onStrategyChange(s)}
                title={t('strategy.' + s + '.hint')}
                className={
                  'rounded-full px-3 py-1 text-[13px] font-medium transition ' +
                  (active
                    ? 'bg-card text-brand-deep font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-mut hover:text-ink')
                }
              >
                {t('strategy.' + s)}
              </button>
            )
          })}
        </div>
      </div>

      {level === 'overload' && (
        <div className="mt-4 rounded-xl bg-danger-soft/85 px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
          <p className="mb-1 font-semibold text-danger">{t('load.hint.overload')}</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>{t('load.advice.1')}</li>
            <li>{t('load.advice.2', { h: dailyHours, target })}</li>
          </ul>
        </div>
      )}
      {level === 'tight' && <p className="mt-3.5 text-[13px] text-warn">{t('load.hint.tight')}</p>}
      {level === 'easy' && <p className="mt-3.5 text-[13px] text-brand-deep">{t('load.hint.ease')}</p>}
    </section>
  )
}
