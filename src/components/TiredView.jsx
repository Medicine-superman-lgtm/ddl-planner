import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Play, ChevronDown, ChevronUp } from 'lucide-react'
import { getMicrotaskLabel } from '../lib/decompose'
import { spring } from '../lib/motion'

export function TiredView({
  t,
  lang,
  priorityRows,
  doneTodayRows,
  onToggleMicrotask,
  onStartFocus,
}) {
  const [doneExpanded, setDoneExpanded] = useState(true)
  const topRows = priorityRows.slice(0, 3)

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="notes-card rounded-3xl p-6 sm:p-8">
        <div>
          <h2 className="text-[19px] font-semibold tracking-tight text-ink">
            {t('tired.title')}
          </h2>
          <p className="mt-1 text-[13.5px] text-mut">{t('tired.subtitle')}</p>
        </div>

        {/* 上半部分：今日最优先的 2–3 条短时微任务 */}
        <div className="mt-5 space-y-2.5">
          {topRows.length === 0 ? (
            <div className="rounded-2xl bg-brand-soft/60 px-4 py-8 text-center text-[14.5px] font-medium text-brand-deep">
              {t('tired.allClear')}
            </div>
          ) : (
            topRows.map(({ task, mt }) => {
              const label = getMicrotaskLabel(mt, lang, t)
              return (
                <motion.div
                  key={mt.id}
                  layout="position"
                  transition={spring}
                  className="flex items-center gap-3.5 rounded-2xl border border-black/[0.06] bg-paper px-4 py-3.5 transition hover:border-brand/25 hover:bg-white"
                >
                  <button
                    type="button"
                    onClick={() => onToggleMicrotask(task.id, mt.id)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-mut/45 text-transparent transition hover:border-brand"
                  >
                    <Check size={12} strokeWidth={3} />
                  </button>

                  <div
                    onClick={() => onStartFocus(task, mt)}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-[15px] font-medium leading-snug text-ink">{label}</div>
                    <div className="mt-0.5 truncate text-[12.5px] tabular-nums text-mut">
                      {task.name} · {mt.nominal} min
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartFocus(task, mt)}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-3.5 py-1.5 text-[12.5px] font-semibold text-brand transition hover:bg-brand hover:text-white"
                  >
                    <Play size={11} fill="currentColor" />
                    <span>{t('full.focusBtn')}</span>
                  </button>
                </motion.div>
              )
            })
          )}
        </div>

        {/* 下半部分：浅灰紧凑折叠样式列出今日已完成条目 */}
        {doneTodayRows.length > 0 && (
          <div className="mt-6 border-t border-line/80 pt-4">
            <button
              type="button"
              onClick={() => setDoneExpanded((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl px-1 py-1 text-[13px] font-medium text-mut transition hover:text-ink-soft"
            >
              <span>{t('tired.doneSection', { n: doneTodayRows.length })}</span>
              {doneExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            {doneExpanded && (
              <div className="mt-2 space-y-1.5 rounded-2xl bg-fog/85 p-3">
                {doneTodayRows.map(({ task, mt }) => {
                  const label = getMicrotaskLabel(mt, lang, t)
                  return (
                    <div
                      key={mt.id}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13.5px]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleMicrotask(task.id, mt.id)}
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand/80 text-white"
                      >
                        <Check size={10} strokeWidth={3.2} />
                      </button>
                      <span className="min-w-0 flex-1 truncate text-mut line-through">
                        {label}
                      </span>
                      <span className="shrink-0 text-[12px] text-mut/80">{task.name}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
