import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trash2, Play, Check } from 'lucide-react'
import {
  computePriority,
  getTaskProgress,
  getTaskStages,
  getMicrotaskLabel,
} from '../lib/decompose'
import { todayStr, daysBetween, fmtDate } from '../lib/dates'
import { spring } from '../lib/motion'

function fmtDurationHeader(minutes, lang) {
  const total = Math.round(minutes || 0)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (lang === 'en') {
    if (h && m) return `${h}h ${m}m`
    if (h) return `${h}h`
    return `${m}m`
  }
  if (h && m) return `${h} 小时 ${m} 分`
  if (h) return `${h} 小时`
  return `${m} 分钟`
}

function fmtGroupHeading(dateStr, lang) {
  const diff = daysBetween(todayStr(), dateStr)
  const d = fmtDate(dateStr, lang)
  if (diff === 0) return lang === 'en' ? `Today · ${d}` : `今天 · ${d}`
  if (diff === 1) return lang === 'en' ? `Tomorrow · ${d}` : `明天 · ${d}`
  if (diff < 0) return lang === 'en' ? `Overdue · ${d}` : `逾期 · ${d}`
  return d
}

function fmtRemainDays(daysLeft, t) {
  if (daysLeft === 0) return t('full.dueToday')
  if (daysLeft < 0) return t('full.overdue', { d: -daysLeft })
  return t('full.daysLeft', { d: daysLeft })
}

export function FullView({
  t,
  lang,
  tasks,
  selectedId,
  sortBy,
  onSelectTask,
  onToggleSort,
  onToggleMicrotask,
  onStartFocus,
  onDeferTaskToday,
  onDeleteTask,
}) {
  const activeTask = tasks.find((x) => x.id === selectedId) || tasks[0]
  const [stageFilter, setStageFilter] = useState('all')
  const [showFuture, setShowFuture] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setStageFilter('all')
    setConfirmDelete(false)
  }, [activeTask?.id])

  const today = todayStr()

  const detail = useMemo(() => {
    if (!activeTask) return null
    const prog = getTaskProgress(activeTask)
    const pri = computePriority(activeTask)
    const stages = getTaskStages(activeTask, lang, t)

    const filteredMts =
      stageFilter === 'all'
        ? activeTask.microtasks
        : activeTask.microtasks.filter((m) => (m.stage || '核心推进') === stageFilter)

    const sorted = [...filteredMts].sort((a, b) =>
      (a.dueDate || '').localeCompare(b.dueDate || ''),
    )

    const todayMap = new Map()
    const futureMap = new Map()
    let todayUnfinished = 0

    for (const m of activeTask.microtasks) {
      if (!m.completed && m.dueDate && m.dueDate <= today) todayUnfinished += 1
    }

    for (const m of sorted) {
      const dKey = m.dueDate || today
      const target = dKey <= today ? todayMap : futureMap
      if (!target.has(dKey)) target.set(dKey, [])
      target.get(dKey).push(m)
    }

    return {
      prog,
      pri,
      stages,
      todayGroups: [...todayMap.entries()],
      futureGroups: [...futureMap.entries()],
      todayUnfinished,
    }
  }, [activeTask, stageFilter, lang, t, today])

  if (!activeTask || !detail) return null

  const { prog, pri, stages, todayGroups, futureGroups, todayUnfinished } = detail
  const visibleGroups =
    stageFilter !== 'all' || showFuture ? [...todayGroups, ...futureGroups] : todayGroups

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 3000)
      return
    }
    onDeleteTask(activeTask.id)
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      {/* 左栏（约 30% 宽）：全部项目极简列表 */}
      <aside className="notes-card rounded-3xl p-4 sm:p-5 lg:col-span-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold text-ink-soft">
            {t('full.allProjects', { n: tasks.length })}
          </h2>
          <button
            type="button"
            onClick={onToggleSort}
            className="rounded-full px-2.5 py-1 text-[12.5px] font-medium text-mut transition hover:bg-fog hover:text-ink"
          >
            {sortBy === 'deadline' ? t('full.sortDeadline') : t('full.sortPriority')}
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {tasks.map((tk) => {
            const p = getTaskProgress(tk)
            const pr = computePriority(tk)
            const selected = tk.id === activeTask.id
            const remainText = fmtRemainDays(pr.daysLeft, t)

            return (
              <button
                key={tk.id}
                type="button"
                onClick={() => onSelectTask(tk.id)}
                className={
                  'w-full rounded-2xl px-3.5 py-3 text-left transition ' +
                  (selected
                    ? 'bg-[#E9EFEA] ring-1 ring-brand/20'
                    : 'bg-fog/55 hover:bg-fog')
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      'truncate text-[14.5px] ' +
                      (selected ? 'font-semibold text-ink' : 'font-medium text-ink')
                    }
                  >
                    {tk.name}
                  </span>
                  <span
                    className={
                      'shrink-0 text-[12px] tabular-nums ' +
                      (pr.daysLeft <= 1 && p.remainCount > 0 ? 'font-medium text-warn' : 'text-mut')
                    }
                  >
                    {remainText}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-300"
                      style={{ width: `${p.pct}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right text-[12px] font-medium tabular-nums text-ink-soft">
                    {p.pct}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </aside>

      {/* 右栏（约 70% 宽）：选中项目详情 */}
      <section className="notes-card rounded-3xl p-5 sm:p-7 lg:col-span-8">
        {/* 顶行：类型胶囊 + DDL | 顺延今日未完成 + 删除 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <span className="rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">
              {t('form.type.' + (activeTask.type || 'custom'))}
            </span>
            <span className="tabular-nums text-mut">
              {t('full.ddlLine', {
                date: activeTask.deadline,
                remain: fmtRemainDays(pri.daysLeft, t),
              })}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {todayUnfinished > 0 && (
              <button
                type="button"
                onClick={() => onDeferTaskToday(activeTask.id)}
                className="rounded-full border border-line bg-fog px-3 py-1 text-[12.5px] font-medium text-ink-soft transition hover:border-brand/30 hover:bg-brand-soft/60 hover:text-brand"
              >
                {t('full.deferToday')}
              </button>
            )}
            <button
              type="button"
              onClick={handleDelete}
              title={t('menu.clearAll')}
              className={
                'flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-medium transition ' +
                (confirmDelete
                  ? 'bg-danger text-white'
                  : 'text-mut hover:bg-danger-soft hover:text-danger')
              }
            >
              <Trash2 size={15} />
              {confirmDelete && <span>{t('full.deleteConfirm')}</span>}
            </button>
          </div>
        </div>

        {/* 大号项目标题 */}
        <h1 className="mt-3.5 text-[22px] font-semibold tracking-tight text-ink sm:text-[24px]">
          {activeTask.name}
        </h1>

        {/* 阶段进度区 */}
        <div className="mt-5 rounded-2xl border border-line/80 bg-fog/65 p-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold text-ink-soft">{t('full.stageProgress')}</span>
            <span className="font-medium tabular-nums text-mut">
              {prog.doneCount}/{prog.totalCount} · {fmtDurationHeader(prog.totalMin, lang)}
            </span>
          </div>

          {/* 分段式水平进度条 */}
          <div className="mt-2.5 flex h-2 w-full gap-1.5">
            {stages.map((st) => {
              const stPct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0
              return (
                <div
                  key={st.key}
                  style={{ flexGrow: Math.max(1, st.total), flexBasis: 0 }}
                  className="h-full overflow-hidden rounded-full bg-black/[0.07]"
                >
                  <motion.div
                    initial={false}
                    animate={{ width: `${stPct}%` }}
                    transition={spring}
                    className="h-full rounded-full bg-brand"
                  />
                </div>
              )
            })}
          </div>

          {/* 横向阶段筛选胶囊 */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={
                'rounded-full px-3 py-1 text-[12.5px] font-medium transition ' +
                (stageFilter === 'all'
                  ? 'bg-brand text-white'
                  : 'bg-white text-ink-soft border border-line hover:border-brand/30')
              }
            >
              {t('full.filterAll')}
            </button>

            {stages.map((st) => {
              const active = stageFilter === st.key
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStageFilter(active ? 'all' : st.key)}
                  className={
                    'rounded-full px-3 py-1 text-[12.5px] font-medium tabular-nums transition ' +
                    (active
                      ? 'bg-brand text-white'
                      : 'bg-white text-ink-soft border border-line hover:border-brand/30')
                  }
                >
                  • {st.label} {st.done}/{st.total}
                </button>
              )
            })}
          </div>
        </div>

        {/* 按日期分组的任务列表 */}
        <div className="mt-6 space-y-5">
          {visibleGroups.length === 0 ? (
            <p className="py-6 text-center text-[13.5px] text-mut">{t('full.noStepsInFilter')}</p>
          ) : (
            visibleGroups.map(([dateKey, mts]) => (
              <div key={activeTask.id + dateKey}>
                <div className="mb-2.5 px-1 text-[13px] font-semibold text-mut">
                  {fmtGroupHeading(dateKey, lang)}
                </div>
                <div className="space-y-2">
                  <AnimatePresence initial={false}>
                    {mts.map((m) => {
                      const title = getMicrotaskLabel(m, lang, t)
                      const stageName = m.stage || '步骤'
                      return (
                        <motion.div
                          key={m.id}
                          layout="position"
                          transition={spring}
                          className={
                            'flex items-center gap-3 rounded-2xl border px-4 py-3 transition ' +
                            (m.completed
                              ? 'border-line/60 bg-fog/55'
                              : 'border-black/[0.06] bg-white hover:border-brand/25')
                          }
                        >
                          <button
                            type="button"
                            onClick={() => onToggleMicrotask(activeTask.id, m.id)}
                            aria-label={title}
                            className={
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ' +
                              (m.completed
                                ? 'border-brand bg-brand text-white'
                                : 'border-mut/45 text-transparent hover:border-brand')
                            }
                          >
                            <Check size={12} strokeWidth={3.2} />
                          </button>

                          <div
                            onClick={() => !m.completed && onStartFocus(activeTask, m)}
                            className="min-w-0 flex-1 cursor-pointer"
                          >
                            <div
                              className={
                                'text-[15px] leading-snug ' +
                                (m.completed
                                  ? 'text-mut line-through decoration-mut/60'
                                  : 'font-medium text-ink')
                              }
                            >
                              {title}
                            </div>
                            <div className="mt-0.5 text-[12.5px] tabular-nums text-mut">
                              {stageName} · {m.stageIndex}/{m.stageCount} · {m.nominal} min
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onStartFocus(activeTask, m)}
                            className={
                              'flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition ' +
                              (m.completed
                                ? 'bg-fog text-mut hover:bg-line/70'
                                : 'bg-brand-soft text-brand hover:bg-brand hover:text-white')
                            }
                          >
                            <Play size={11} fill="currentColor" />
                            <span>{t('full.focusBtn')}</span>
                          </button>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 底部通栏灰底圆角按钮：收起/展开后续日程 */}
        {stageFilter === 'all' && futureGroups.length > 0 && (
          <button
            type="button"
            onClick={() => setShowFuture((v) => !v)}
            className="mt-6 w-full rounded-2xl bg-fog py-2.5 text-[13px] font-medium text-ink-soft transition hover:bg-line/75 hover:text-ink"
          >
            {showFuture
              ? t('full.collapseFuture')
              : t('full.expandFuture', { n: futureGroups.length })}
          </button>
        )}
      </section>
    </div>
  )
}
