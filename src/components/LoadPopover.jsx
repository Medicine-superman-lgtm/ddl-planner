import { motion } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { STRATEGIES } from '../lib/decompose'
import { spring } from '../lib/motion'

export function LoadPopover({
  t,
  stats,
  dailyMinutes,
  strategy,
  onDailyChange,
  onStrategyChange,
  onDeferExcess,
}) {
  const cap = Math.max(30, dailyMinutes)
  const hours = Math.round((cap / 60) * 10) / 10
  const excess = Math.max(0, stats.planned - cap)
  const overloaded = excess > 0
  const pct = Math.min(100, Math.round((stats.planned / cap) * 100))

  const stepHours = (delta) => {
    const next = Math.min(12, Math.max(0.5, Math.round((hours + delta) * 2) / 2))
    onDailyChange(next)
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -4 }}
      transition={spring}
      onClick={(e) => e.stopPropagation()}
      className="popover-shadow absolute right-0 top-[calc(100%+10px)] z-50 w-[316px] rounded-3xl p-5 sm:w-[348px]"
    >
      {/* 顶部：今日全局负荷 + 数值 + 细长进度条 */}
      <div className="flex items-center justify-between text-[14px]">
        <span className="font-semibold text-ink">{t('load.title')}</span>
        <span
          className={
            'font-semibold tabular-nums ' + (overloaded ? 'text-warn' : 'text-ink-soft')
          }
        >
          {stats.planned}m / {hours}h
        </span>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-line/80">
        <motion.div
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={spring}
          className={'h-full rounded-full ' + (overloaded ? 'bg-warn' : 'bg-brand')}
        />
      </div>

      {/* 每日可用上限步进器 */}
      <div className="mt-4 flex items-center justify-between">
        <span className="text-[13.5px] text-ink-soft">{t('load.dailyCap')}</span>
        <div className="flex items-center gap-1.5 rounded-full border border-line bg-fog px-1.5 py-1">
          <button
            type="button"
            aria-label="decrease daily limit"
            onClick={() => stepHours(-0.5)}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:text-ink"
          >
            <Minus size={13} />
          </button>
          <span className="min-w-[44px] text-center text-[13.5px] font-semibold tabular-nums text-ink">
            {hours}h
          </span>
          <button
            type="button"
            aria-label="increase daily limit"
            onClick={() => stepHours(0.5)}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:text-ink"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* 全局排期节奏 */}
      <div className="mt-4">
        <div className="mb-2 text-[13px] text-ink-soft">{t('load.rhythm')}</div>
        <div className="relative grid grid-cols-3 rounded-full bg-fog p-1 border border-line/80">
          {STRATEGIES.map((s) => {
            const active = strategy === s
            return (
              <button
                key={s}
                type="button"
                onClick={() => onStrategyChange(s)}
                className={
                  'relative rounded-full py-1.5 text-[12.5px] font-medium transition-colors ' +
                  (active ? 'text-ink font-semibold' : 'text-mut hover:text-ink-soft')
                }
              >
                {active && (
                  <motion.span
                    layoutId="load-rhythm-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                  />
                )}
                <span className="relative z-10">{t('strategy.' + s)}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 超负荷温和顺延通栏按钮 */}
      {overloaded && (
        <button
          type="button"
          onClick={onDeferExcess}
          className="mt-4 w-full rounded-2xl bg-brand-soft px-4 py-2.5 text-[13px] font-semibold tabular-nums text-brand transition hover:bg-brand hover:text-white"
        >
          {t('load.deferExcess', { m: excess })}
        </button>
      )}
    </motion.div>
  )
}
