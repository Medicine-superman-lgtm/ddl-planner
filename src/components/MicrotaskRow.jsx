import { motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { todayStr, relativeDay } from '../lib/dates'
import { getMicrotaskLabel } from '../lib/decompose'
import { spring } from '../lib/motion'

export function MicrotaskRow({
  t,
  lang,
  task,
  mt,
  showDate = true,
  showTaskName = false,
  onToggle,
  onStart,
}) {
  const label = getMicrotaskLabel(mt, lang, t)
  const pct = Math.min(100, Math.round(((mt.elapsed || 0) / mt.buffered) * 100))
  const overdue = mt.dueDate && mt.dueDate < todayStr()
  const dueToday = mt.dueDate && mt.dueDate === todayStr()

  return (
    <motion.div
      layout="position"
      transition={spring}
      className={
        'group flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ' +
        (mt.completed
          ? 'border-line/60 bg-fog/60'
          : 'border-black/[0.06] bg-paper hover:border-brand/30 hover:bg-white')
      }
    >
      <motion.button
        type="button"
        onClick={() => onToggle(task.id, mt.id)}
        aria-label={mt.completed ? t('mt.done') : t('mt.focus')}
        whileTap={{ scale: 0.84 }}
        animate={{ scale: mt.completed ? [1, 1.18, 1] : 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={
          'flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ' +
          (mt.completed
            ? 'border-brand bg-brand text-white'
            : 'border-mut/45 text-transparent hover:border-brand')
        }
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
          <motion.path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: mt.completed ? 1 : 0, opacity: mt.completed ? 1 : 0 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
          />
        </svg>
      </motion.button>

      <div
        className="min-w-0 flex-1 cursor-pointer"
        onClick={() => !mt.completed && onStart(task, mt, 'focus25')}
      >
        <div className="flex items-center gap-2">
          <span
            className={
              'text-[15px] leading-snug ' +
              (mt.completed ? 'text-mut line-through decoration-mut/50' : 'font-medium text-ink')
            }
          >
            {label}
          </span>
          {overdue && !mt.completed && (
            <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[12px] font-semibold text-danger">
              {t('mt.overdue')}
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-mut">
          {showTaskName && <span className="truncate font-medium text-ink-soft">{task.name}</span>}
          {mt.stage && !String(label).startsWith(mt.stage) && (
            <span className="rounded-md bg-line/70 px-1.5 py-0.5 text-[12px] text-ink-soft">
              {t(mt.stage)}
            </span>
          )}
          {showDate && mt.dueDate && (
            <span className={dueToday ? 'font-medium text-brand-deep' : ''}>
              {relativeDay(mt.dueDate, lang)}
            </span>
          )}
          <span>{t('mt.buffered', { m: mt.buffered })}</span>
        </div>
        {!mt.completed && mt.elapsed > 0 && (
          <div className="mt-2 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-line/70">
            <div className="h-full rounded-full bg-mb transition-all" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onStart(task, mt, 'focus15')}
          title={t('pomo.focus15')}
          className="hidden rounded-full border border-black/[0.08] bg-white px-2.5 py-1 text-[12px] font-medium text-ink-soft transition hover:border-mb hover:text-mb-deep sm:block"
        >
          {t('mt.start15')}
        </button>
        <button
          type="button"
          onClick={() => onStart(task, mt, 'focus25')}
          title={t('pomo.focus25')}
          className={
            'flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold text-white transition ' +
            (mt.completed ? 'bg-mut/60' : 'bg-brand hover:bg-brand-deep')
          }
        >
          <Play size={13} fill="currentColor" />
          {t('mt.focus')}
        </button>
      </div>
    </motion.div>
  )
}
