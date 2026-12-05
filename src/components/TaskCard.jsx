import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PhaseStrip } from './PhaseStrip.jsx'
import { spring } from '../lib/motion'
import {
  ClipboardList,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  CalendarClock,
  RefreshCw,
} from 'lucide-react'
import { MicrotaskRow } from './MicrotaskRow.jsx'
import { relativeDay, fmtDateFull, todayStr } from '../lib/dates'
import { computePriority, getTaskProgress } from '../lib/decompose'
import { TYPE_ICONS, PRIORITY_STYLE } from '../lib/meta'
import { fmtMinutes } from '../lib/format'

const IMP_CYCLE = { high: 'medium', medium: 'low', low: 'high' }

export function TaskCard({
  t,
  lang,
  task,
  collapsed,
  onToggleCollapse,
  onToggle,
  onStart,
  onDelete,
  onCycleImportance,
  onDeferToday,
  onRebalance,
}) {
  const Icon = TYPE_ICONS[task.type] || ClipboardList
  const [confirming, setConfirming] = useState(false)
  const [showFutureDays, setShowFutureDays] = useState(false)

  const today = todayStr()
  const prog = getTaskProgress(task)
  const pri = computePriority(task)
  const priStyle = PRIORITY_STYLE[pri.quadrant] || PRIORITY_STYLE.P4

  const { todayGroups, futureGroups, todayUnfinishedCount } = useMemo(() => {
    const sorted = [...task.microtasks].sort((a, b) =>
      (a.dueDate || '').localeCompare(b.dueDate || ''),
    )
    const map = new Map()
    let todayPending = 0
    for (const m of sorted) {
      const key = m.dueDate || 'none'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(m)
      if (!m.completed && m.dueDate && m.dueDate <= today) todayPending += 1
    }
    const tGroups = []
    const fGroups = []
    for (const entry of map.entries()) {
      const [date] = entry
      if (date !== 'none' && date <= today) tGroups.push(entry)
      else fGroups.push(entry)
    }
    return { todayGroups: tGroups, futureGroups: fGroups, todayUnfinishedCount: todayPending }
  }, [task.microtasks, today])

  const handleDelete = () => {
    if (!confirming) {
      setConfirming(true)
      setTimeout(() => setConfirming(false), 3000)
      return
    }
    onDelete(task.id)
  }

  const visibleGroups = showFutureDays ? [...todayGroups, ...futureGroups] : todayGroups

  return (
    <motion.article
      layout="position"
      id={`task-card-${task.id}`}
      initial={{ opacity: 0, scale: 0.98, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={spring}
      className="notes-card flex flex-col overflow-hidden rounded-2xl"
    >
      <header className="px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft/90 text-brand">
                <Icon size={16} />
              </span>
              <h3 className="truncate text-[16px] font-semibold text-ink">{task.name}</h3>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-mut">
              <button
                type="button"
                onClick={() => onCycleImportance(task.id, IMP_CYCLE[task.importance || 'medium'])}
                title={t('importance.label')}
                className={
                  'rounded-full border px-2.5 py-0.5 text-[12px] font-semibold transition hover:opacity-85 ' +
                  priStyle
                }
              >
                {t('priority.' + pri.quadrant)}
              </button>
              <span className="flex items-center gap-1">
                <Calendar size={13} />
                {fmtDateFull(task.deadline, lang)}
              </span>
              <span>{t('task.micro', { done: prog.doneCount, total: prog.totalCount })}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleCollapse(task.id)}
              title={collapsed ? t('task.expand') : t('task.collapse')}
              className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-fog hover:text-ink"
            >
              {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              title={t('task.delete')}
              className={
                'flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium transition ' +
                (confirming
                  ? 'bg-danger text-white'
                  : 'text-mut hover:bg-danger-soft hover:text-danger')
              }
            >
              <Trash2 size={14} />
              {confirming && <span>{t('task.deleteConfirm')}</span>}
            </button>
          </div>
        </div>

        {/* 简短描述摘要与参考文件名标签（不存大体积正文或 Base64） */}
        {(task.descriptionSummary || (task.attachmentNames && task.attachmentNames.length > 0)) && (
          <div className="mt-3 space-y-1.5">
            {task.descriptionSummary && (
              <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-soft">
                {task.descriptionSummary}
              </p>
            )}
            {task.attachmentNames && task.attachmentNames.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {task.attachmentNames.map((fn, idx) => (
                  <span
                    key={idx}
                    className="inline-flex max-w-[200px] truncate rounded-full border border-black/[0.06] bg-fog px-2.5 py-0.5 text-[11.5px] text-mut"
                  >
                    📎 {fn}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 进度条 */}
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/80">
            <div
              className="h-full rounded-full bg-brand transition-all duration-500"
              style={{ width: `${prog.pct}%` }}
            />
          </div>
          <span className="text-[13px] font-semibold text-brand-deep">{prog.pct}%</span>
          <span className="text-[13px] text-mut">
            {prog.remainMin === 0
              ? t('overview.doneAll')
              : t('task.remain', { time: fmtMinutes(prog.remainMin, lang) })}
          </span>
        </div>
      </header>

      <AnimatePresence initial={false}>
      {!collapsed && (
        <motion.div
          key="body"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
        <div className="border-t border-line/70 px-5 pb-5 pt-4 sm:px-6">
          {/* 动态应变操作条 */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-mut">
              {todayUnfinishedCount > 0
                ? t('task.todayCount', { n: todayUnfinishedCount })
                : t('task.noToday')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {todayUnfinishedCount > 0 && task.deadline > today && (
                <button
                  type="button"
                  onClick={() => onDeferToday(task.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-fog px-2.5 py-1 text-[12px] font-medium text-ink-soft transition hover:border-brand/40 hover:bg-brand-soft/60 hover:text-brand-deep"
                >
                  <CalendarClock size={13} />
                  {t('task.deferToday')}
                </button>
              )}
              {prog.remainCount > 0 && (
                <button
                  type="button"
                  onClick={() => onRebalance(task.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-fog px-2.5 py-1 text-[12px] font-medium text-ink-soft transition hover:border-mb/50 hover:text-mb-deep"
                >
                  <RefreshCw size={12} />
                  {t('task.rebalance')}
                </button>
              )}
            </div>
          </div>

          {task.phases && task.phases.length > 0 && <PhaseStrip t={t} lang={lang} task={task} />}

          {/* 日程步骤列表 */}
          <div className="space-y-4">
            {visibleGroups.map(([date, mts]) => (
              <div key={task.id + date}>
                {date !== 'none' && (
                  <div className="mb-2 px-1 text-[13px] font-semibold text-mut">
                    {relativeDay(date, lang)}
                  </div>
                )}
                <div className="space-y-2">
                  {mts.map((m) => (
                    <MicrotaskRow
                      key={m.id}
                      t={t}
                      lang={lang}
                      task={task}
                      mt={m}
                      showDate={false}
                      onToggle={onToggle}
                      onStart={onStart}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {futureGroups.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFutureDays((v) => !v)}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-line/80 bg-fog/80 py-2.5 text-[13px] font-medium text-ink-soft transition hover:border-brand/30 hover:bg-brand-soft/40 hover:text-brand-deep"
            >
              {showFutureDays ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {showFutureDays
                ? t('task.hideFutureDays')
                : t('task.showAllDays', { n: futureGroups.length })}
            </button>
          )}
        </div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.article>
  )
}
