import { PhaseBar } from './PhaseBar.jsx'
import { PHASE_COLORS } from '../lib/meta'
import { fmtDate } from '../lib/dates'
import { fmtMinutes } from '../lib/format'

// 手动拆解任务：各阶段占比、预计耗时、建议完成节点与完成度
export function PhaseStrip({ t, lang, task }) {
  const rows = task.phases.map((p, i) => {
    const mts = task.microtasks.filter((m) => m.phaseId === p.id)
    const total = mts.reduce((s, m) => s + m.buffered, 0)
    const done = mts.reduce(
      (s, m) => s + (m.completed ? m.buffered : Math.min(m.elapsed || 0, m.buffered)),
      0,
    )
    const last = mts.map((m) => m.dueDate).filter(Boolean).sort().pop()
    return {
      ...p,
      color: PHASE_COLORS[i % PHASE_COLORS.length],
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      last,
    }
  })

  return (
    <div className="mb-4 rounded-2xl border border-line/80 bg-fog/70 p-4">
      <div className="mb-3 text-[13px] font-semibold text-mut">{t('manual.phases')}</div>
      <PhaseBar phases={rows} total={100} />
      <ul className="mt-3.5 space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2.5 text-[13px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{r.name}</span>
            <span className="shrink-0 text-mut">{r.weight}%</span>
            <span className="hidden shrink-0 text-mut sm:inline">
              {t('manual.est', { time: fmtMinutes(r.minutes, lang) })}
            </span>
            {r.last && (
              <span className="shrink-0 text-mut">
                {t('manual.milestone', { date: fmtDate(r.last, lang) })}
              </span>
            )}
            <span className="w-9 shrink-0 text-right font-semibold text-brand-deep">{r.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
