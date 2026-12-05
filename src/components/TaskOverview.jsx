import { useState } from 'react'
import {
  Plus,
  Trash2,
  ArrowUpDown,
  ChevronsUpDown,
  ClipboardList,
  Check,
} from 'lucide-react'
import { computePriority, getTaskProgress } from '../lib/decompose'
import { TYPE_ICONS, PRIORITY_STYLE } from '../lib/meta'
import { fmtMinutes } from '../lib/format'

export function TaskOverview({
  t,
  lang,
  tasks,
  sortBy,
  allCollapsed,
  onToggleSort,
  onToggleCollapseAll,
  onSelectTask,
  onNewTask,
  onDeleteTask,
}) {
  const [confirmId, setConfirmId] = useState(null)

  const handleDelete = (e, taskId) => {
    e.stopPropagation()
    if (confirmId !== taskId) {
      setConfirmId(taskId)
      setTimeout(() => {
        setConfirmId((curr) => (curr === taskId ? null : curr))
      }, 3000)
      return
    }
    setConfirmId(null)
    onDeleteTask(taskId)
  }

  return (
    <section className="notes-card mb-6 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[16px] font-semibold text-ink">{t('overview.title')}</h2>
          <span className="rounded-full bg-fog px-2.5 py-0.5 text-[13px] font-medium text-mut border border-line/80">
            {t('overview.count', { n: tasks.length })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSort}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-fog px-3 py-1.5 text-[13px] font-medium text-ink-soft transition hover:border-brand/35 hover:text-ink"
          >
            <ArrowUpDown size={13} />
            {sortBy === 'priority' ? t('overview.sort.priority') : t('overview.sort.deadline')}
          </button>

          <button
            type="button"
            onClick={onToggleCollapseAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-fog px-3 py-1.5 text-[13px] font-medium text-ink-soft transition hover:border-brand/35 hover:text-ink"
          >
            <ChevronsUpDown size={13} />
            {allCollapsed ? t('overview.expandAll') : t('overview.collapseAll')}
          </button>

          <button
            type="button"
            onClick={onNewTask}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-brand-deep"
          >
            <Plus size={14} />
            {t('new.task')}
          </button>
        </div>
      </div>

      <div className="mt-4 divide-y divide-line/70">
        {tasks.map((task) => {
          const Icon = TYPE_ICONS[task.type] || ClipboardList
          const pri = computePriority(task)
          const prog = getTaskProgress(task)
          const priStyle = PRIORITY_STYLE[pri.quadrant] || PRIORITY_STYLE.P4
          const isConfirming = confirmId === task.id

          let ddlTag = t('overview.daysLeft', { d: pri.daysLeft })
          if (pri.daysLeft === 0) ddlTag = t('overview.dueToday')
          else if (pri.daysLeft < 0) ddlTag = t('overview.overdue', { d: -pri.daysLeft })

          return (
            <div
              key={task.id}
              onClick={() => onSelectTask(task.id)}
              className="group flex cursor-pointer flex-col gap-2.5 py-3.5 transition hover:bg-fog/60 sm:flex-row sm:items-center sm:gap-4 rounded-xl px-2 -mx-2"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft/80 text-brand">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[15px] font-medium text-ink group-hover:text-brand-deep">
                      {task.name}
                    </span>
                    <span
                      className={
                        'shrink-0 rounded-full border px-2 py-0.5 text-[12px] font-semibold ' +
                        priStyle
                      }
                    >
                      {t('priority.' + pri.quadrant)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-mut">
                    <span>{t('form.type.' + task.type)}</span>
                    <span>{ddlTag}</span>
                    <span>
                      {t('task.micro', { done: prog.doneCount, total: prog.totalCount })}
                    </span>
                  </div>
                </div>
              </div>

              {/* 百分比进度条 + 已完成/剩余直观展示 */}
              <div className="flex items-center gap-3 sm:w-60 sm:shrink-0">
                <div className="flex-1">
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-brand-deep">
                      {t('overview.used', { pct: prog.pct })}
                    </span>
                    <span className="text-mut">
                      {prog.remainMin === 0
                        ? t('overview.doneAll')
                        : t('overview.left', { time: fmtMinutes(prog.remainMin, lang) })}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-line/80">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-500"
                      style={{ width: `${prog.pct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleDelete(e, task.id)}
                  title={isConfirming ? t('task.deleteConfirm') : t('task.delete')}
                  className={
                    'flex h-8 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-[13px] font-medium transition ' +
                    (isConfirming
                      ? 'bg-danger text-white'
                      : 'text-mut hover:bg-danger-soft hover:text-danger')
                  }
                >
                  {isConfirming ? <Check size={14} /> : <Trash2 size={15} />}
                  {isConfirming && <span>{t('task.deleteConfirm')}</span>}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
