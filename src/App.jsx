import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Sparkles, Play } from 'lucide-react'
import { Header } from './components/Header.jsx'
import { EnergyBar } from './components/EnergyBar.jsx'
import { LoadBar } from './components/LoadBar.jsx'
import { TaskOverview } from './components/TaskOverview.jsx'
import { TaskForm } from './components/TaskForm.jsx'
import { TaskCard } from './components/TaskCard.jsx'
import { MicrotaskRow } from './components/MicrotaskRow.jsx'
import { PomodoroOverlay } from './components/PomodoroOverlay.jsx'
import { AiSettingsModal } from './components/AiSettingsModal.jsx'
import { makeT } from './lib/i18n'
import { spring, ease } from './lib/motion'
import { loadTasks, saveTasks, loadSettings, saveSettings } from './lib/store'
import { buildSamples } from './lib/seed'
import {
  loadAiConfig,
  saveAiConfig,
  clearAiConfig,
  hasCustomKey,
  getFreeQuota,
  decomposeWithAi,
} from './lib/ai'
import {
  createManualTask,
  rescheduleAllWithStrategy,
  autoRebalanceOverdue,
  deferTodayToFuture,
  rebalanceTask,
  computePriority,
  todayStats,
  loadLevel,
  recommendMicrotask,
  getMicrotaskLabel,
} from './lib/decompose'
import { todayStr } from './lib/dates'

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [tasks, setTasks] = useState(loadTasks)
  const [aiConfig, setAiConfig] = useState(loadAiConfig)
  const [quota, setQuota] = useState(getFreeQuota)
  const [formOpen, setFormOpen] = useState(false)
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [pomodoro, setPomodoro] = useState(null)
  const [collapsedIds, setCollapsedIds] = useState(() => new Set())
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const lang = settings.lang
  const strategy = settings.strategy || 'balanced'
  const sortBy = settings.sortBy || 'priority'
  const hasByok = hasCustomKey(aiConfig)
  const t = makeT(lang)

  const showToast = (msg) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 4200)
  }

  useEffect(() => {
    const cur = loadSettings()
    if (!cur.initialized) {
      const samples = buildSamples(cur.strategy || 'balanced')
      saveTasks(samples)
      setTasks(samples)
      const next = { ...cur, initialized: true }
      saveSettings(next)
      setSettings(next)
      return
    }
    const { tasks: rebalanced, movedCount } = autoRebalanceOverdue(
      loadTasks(),
      cur.strategy || 'balanced',
    )
    if (movedCount > 0) {
      saveTasks(rebalanced)
      setTasks(rebalanced)
      showToast(makeT(cur.lang || 'cn')('toast.autoRebalance', { n: movedCount }))
    }
  }, [])

  useEffect(() => {
    saveTasks(tasks)
  }, [tasks])
  useEffect(() => {
    saveSettings(settings)
  }, [settings])
  useEffect(() => () => toastTimer.current && clearTimeout(toastTimer.current), [])

  const stats = useMemo(() => todayStats(tasks), [tasks])
  const level = loadLevel(stats.planned, settings.dailyMinutes)

  const sortedTasks = useMemo(() => {
    const arr = [...tasks]
    if (sortBy === 'priority') {
      arr.sort((a, b) => {
        const pa = computePriority(a)
        const pb = computePriority(b)
        if (pb.score !== pa.score) return pb.score - pa.score
        return a.deadline.localeCompare(b.deadline)
      })
    } else {
      arr.sort((a, b) => a.deadline.localeCompare(b.deadline))
    }
    return arr
  }, [tasks, sortBy])

  const allCollapsed = tasks.length > 0 && tasks.every((tk) => collapsedIds.has(tk.id))

  const tiredRows = useMemo(() => {
    const today = todayStr()
    const rows = []
    for (const task of sortedTasks) {
      for (const mt of task.microtasks) {
        if (mt.dueDate && mt.dueDate <= today) rows.push({ task, mt })
      }
    }
    rows.sort((a, b) => {
      const oa = a.mt.dueDate < today ? 0 : 1
      const ob = b.mt.dueDate < today ? 0 : 1
      if (oa !== ob) return oa - ob
      return a.mt.buffered - b.mt.buffered
    })
    return rows
  }, [sortedTasks])

  const recommended = useMemo(() => recommendMicrotask(tasks), [tasks])

  const toggleLang = (l) => setSettings((s) => ({ ...s, lang: l }))
  const setEnergy = (e) => setSettings((s) => ({ ...s, energy: e }))
  const toggleSort = () =>
    setSettings((s) => ({ ...s, sortBy: s.sortBy === 'priority' ? 'deadline' : 'priority' }))

  const changeDaily = (hours) => {
    const minutes = Math.round(hours * 60)
    setSettings((s) => ({ ...s, dailyMinutes: minutes }))
  }

  const changeStrategy = (next) => {
    setSettings((s) => ({ ...s, strategy: next }))
    setTasks((ts) => rescheduleAllWithStrategy(ts, next))
    showToast(t('toast.strategyChanged', { name: t('strategy.' + next) }))
  }

  const handleSaveAiConfig = (next) => {
    setAiConfig(saveAiConfig(next))
    setAiModalOpen(false)
    showToast(t('ai.modal.savedToast'))
  }
  const handleClearAiConfig = () => {
    setAiConfig(clearAiConfig())
    setQuota(getFreeQuota())
    showToast(t('ai.modal.clearedToast'))
  }

  const openForm = () => {
    setQuota(getFreeQuota())
    setFormOpen(true)
  }

  // 返回 { ok:true } 关闭表单；{ ok:false } 由表单内联提示（不再降级到旧规则引擎）
  const handleSubmit = async (data) => {
    setSubmitting(true)
    try {
      if (data.mode === 'manual') {
        const task = createManualTask({
          name: data.name,
          type: data.type,
          deadline: data.deadline,
          importance: data.importance,
          strategy,
          phases: data.phases,
          dailyMinutes: Math.round(data.dailyHours * 60),
        })
        setTasks((ts) => [...ts, task])
        setFormOpen(false)
        showToast(t('toast.manualOk'))
        return { ok: true }
      }

      const result = await decomposeWithAi({
        name: data.name,
        type: data.type,
        deadline: data.deadline,
        importance: data.importance,
        strategy,
        dailyMinutes: Math.round(data.dailyHours * 60),
        lang,
        description: data.description,
        extractedFileText: data.extractedFileText,
        images: data.images,
        attachmentNames: data.attachmentNames,
      })
      if (result.quota) setQuota(result.quota)
      if (!result.ok) return result

      setTasks((ts) => [...ts, result.task])
      setFormOpen(false)
      if (result.visionFallback) {
        showToast(t('toast.visionFallback'))
      } else if (result.engine === 'ai_byok') {
        showToast(t('toast.aiByokOk', { model: result.model || 'AI' }))
      } else {
        showToast(
          t('toast.aiBuiltinOk', { remain: result.quota.remaining, limit: result.quota.limit }),
        )
      }
      return { ok: true }
    } finally {
      setSubmitting(false)
    }
  }

  const toggleMicrotask = (taskId, microtaskId) => {
    setTasks((ts) =>
      ts.map((task) =>
        task.id !== taskId
          ? task
          : {
              ...task,
              microtasks: task.microtasks.map((m) =>
                m.id !== microtaskId
                  ? m
                  : { ...m, completed: !m.completed, elapsed: m.completed ? 0 : m.buffered },
              ),
            },
      ),
    )
  }

  const deleteTask = (taskId) => {
    setTasks((ts) => ts.filter((x) => x.id !== taskId))
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      next.delete(taskId)
      return next
    })
  }

  const cycleImportance = (taskId, nextImp) =>
    setTasks((ts) => ts.map((task) => (task.id === taskId ? { ...task, importance: nextImp } : task)))

  const handleDeferTaskToday = (taskId) => {
    let feedback = ''
    setTasks((ts) =>
      ts.map((task) => {
        if (task.id !== taskId) return task
        const res = deferTodayToFuture(task, strategy)
        if (res.reason === 'at_deadline') {
          feedback = t('toast.atDeadline')
          return task
        }
        if (res.deferredCount > 0) {
          feedback = t('toast.deferred', { n: res.deferredCount, d: res.daysLeft })
        }
        return res.task
      }),
    )
    if (feedback) showToast(feedback)
  }

  const handleDeferAllToday = () => {
    let totalDeferred = 0
    let maxDays = 0
    let blocked = 0
    setTasks((ts) =>
      ts.map((task) => {
        const res = deferTodayToFuture(task, strategy)
        if (res.reason === 'at_deadline') {
          blocked += 1
          return task
        }
        if (res.deferredCount > 0) {
          totalDeferred += res.deferredCount
          maxDays = Math.max(maxDays, res.daysLeft)
        }
        return res.task
      }),
    )
    if (totalDeferred > 0) showToast(t('toast.deferred', { n: totalDeferred, d: maxDays }))
    else if (blocked > 0) showToast(t('toast.atDeadline'))
  }

  const handleRebalanceTask = (taskId) => {
    setTasks((ts) => ts.map((task) => (task.id === taskId ? rebalanceTask(task, strategy) : task)))
    showToast(t('toast.rebalanced'))
  }

  const toggleCollapseCard = (taskId) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })

  const toggleCollapseAll = () =>
    setCollapsedIds(allCollapsed ? new Set() : new Set(tasks.map((tk) => tk.id)))

  const focusTaskCard = (taskId) => {
    setSettings((s) => (s.energy !== 'full' ? { ...s, energy: 'full' } : s))
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      next.delete(taskId)
      return next
    })
    setTimeout(() => {
      const el = document.getElementById(`task-card-${taskId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 360)
  }

  const startPomodoro = (task, mt, mode) =>
    setPomodoro({
      mode,
      taskId: task.id,
      microtaskId: mt.id,
      taskName: task.name,
      microtaskLabel: getMicrotaskLabel(mt, lang, t),
    })

  const completeFocus = (taskId, microtaskId, minutes) => {
    setTasks((ts) =>
      ts.map((task) =>
        task.id !== taskId
          ? task
          : {
              ...task,
              microtasks: task.microtasks.map((m) => {
                if (m.id !== microtaskId) return m
                const elapsed = (m.elapsed || 0) + minutes
                return { ...m, elapsed, completed: elapsed >= m.buffered }
              }),
            },
      ),
    )
  }

  const loadSample = () => {
    setTasks(buildSamples(strategy))
    setCollapsedIds(new Set())
  }
  const clearAll = () => {
    setTasks([])
    setCollapsedIds(new Set())
  }

  const quotaBanner = !hasByok && (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.05] bg-white/70 px-4 py-2.5 text-[13px] text-ink-soft">
      <span className="flex items-center gap-2">
        <Sparkles size={14} className="shrink-0 text-brand" />
        {quota.remaining > 0
          ? t('ai.quota.freeBanner', { remain: quota.remaining, limit: quota.limit })
          : t('ai.quota.exhaustedBanner', { limit: quota.limit })}
      </span>
      <button
        type="button"
        onClick={() => setAiModalOpen(true)}
        className="font-semibold text-brand-deep underline-offset-2 hover:underline"
      >
        {t('header.aiSettings')}
      </button>
    </div>
  )

  const energy = settings.energy

  return (
    <div className="min-h-screen pb-24">
      <Header
        t={t}
        lang={lang}
        onToggleLang={toggleLang}
        onLoadSample={loadSample}
        onClear={clearAll}
        onOpenAiSettings={() => setAiModalOpen(true)}
        hasByok={hasByok}
        hasTasks={tasks.length > 0}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: 14, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 8, x: '-50%' }}
            transition={spring}
            className="fixed bottom-6 left-1/2 z-[60] max-w-[90vw] rounded-full bg-ink/90 px-5 py-2.5 text-center text-[14px] font-medium text-white shadow-lg backdrop-blur"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto w-full max-w-5xl px-4 pt-7 sm:px-8">
        {tasks.length > 0 && <EnergyBar t={t} value={energy} onChange={setEnergy} />}

        <AnimatePresence mode="wait" initial={false}>
          {tasks.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={ease}
            >
              {quotaBanner}
              <EmptyState t={t} onNew={openForm} onSample={loadSample} />
            </motion.div>
          ) : energy === 'idle' ? (
            // 摆烂模式：其余内容淡出，单张 15 分钟微任务卡平滑居中放大浮现
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={spring}
              className="flex min-h-[52vh] items-center justify-center"
            >
              <IdleView t={t} lang={lang} recommended={recommended} onStart={startPomodoro} />
            </motion.div>
          ) : (
            <motion.div
              key="work"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={ease}
            >
              {quotaBanner}
              <LoadBar
                t={t}
                lang={lang}
                stats={stats}
                level={level}
                dailyMinutes={settings.dailyMinutes}
                strategy={strategy}
                onDailyChange={changeDaily}
                onStrategyChange={changeStrategy}
                onDeferAllToday={handleDeferAllToday}
              />
              <TaskOverview
                t={t}
                lang={lang}
                tasks={sortedTasks}
                sortBy={sortBy}
                allCollapsed={allCollapsed}
                onToggleSort={toggleSort}
                onToggleCollapseAll={toggleCollapseAll}
                onSelectTask={focusTaskCard}
                onNewTask={openForm}
                onDeleteTask={deleteTask}
              />

              {energy === 'tired' ? (
                <TiredView
                  t={t}
                  lang={lang}
                  rows={tiredRows}
                  onToggle={toggleMicrotask}
                  onStart={startPomodoro}
                />
              ) : (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {sortedTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        t={t}
                        lang={lang}
                        task={task}
                        collapsed={collapsedIds.has(task.id)}
                        onToggleCollapse={toggleCollapseCard}
                        onToggle={toggleMicrotask}
                        onStart={startPomodoro}
                        onDelete={deleteTask}
                        onCycleImportance={cycleImportance}
                        onDeferToday={handleDeferTaskToday}
                        onRebalance={handleRebalanceTask}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {!formOpen && energy !== 'idle' && (
          <motion.button
            key="fab"
            type="button"
            onClick={openForm}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileTap={{ scale: 0.95 }}
            transition={spring}
            className="fixed bottom-6 right-5 z-30 flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(47,111,98,0.6)] hover:bg-brand-deep sm:right-6"
          >
            <Plus size={18} />
            {t('new.task')}
          </motion.button>
        )}
      </AnimatePresence>

      <footer className="mx-auto w-full max-w-5xl px-5 pb-10 pt-12 text-center sm:px-8">
        <p className="text-[13px] font-medium text-mut">{t('footer.signature')}</p>
      </footer>

      <AnimatePresence>
        {formOpen && (
          <TaskForm
            key="form"
            t={t}
            lang={lang}
            strategy={strategy}
            hasByok={hasByok}
            quota={quota}
            submitting={submitting}
            dailyHours={settings.dailyMinutes / 60}
            onDailyChange={changeDaily}
            onOpenAiSettings={() => setAiModalOpen(true)}
            onCancel={() => setFormOpen(false)}
            onSubmit={handleSubmit}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aiModalOpen && (
          <AiSettingsModal
            key="ai"
            t={t}
            config={aiConfig}
            quota={quota}
            onSave={handleSaveAiConfig}
            onClear={handleClearAiConfig}
            onClose={() => setAiModalOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pomodoro && (
          <PomodoroOverlay
            key="pomodoro"
            t={t}
            pomodoro={pomodoro}
            onClose={() => setPomodoro(null)}
            onCompleteFocus={completeFocus}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function EmptyState({ t, onNew, onSample }) {
  return (
    <div className="notes-card flex flex-col items-center rounded-3xl px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Sparkles size={24} />
      </div>
      <h2 className="mt-4 text-[20px] font-semibold tracking-tight text-ink">{t('empty.title')}</h2>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-mut">{t('empty.desc')}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onNew}
          className="rounded-full bg-brand px-6 py-2.5 text-[15px] font-semibold text-white transition hover:bg-brand-deep"
        >
          {t('empty.cta')}
        </button>
        <button
          type="button"
          onClick={onSample}
          className="rounded-full border border-black/[0.08] bg-white px-6 py-2.5 text-[15px] font-medium text-ink-soft transition hover:border-mb hover:text-mb-deep"
        >
          {t('empty.sample')}
        </button>
      </div>
    </div>
  )
}

function IdleView({ t, lang, recommended, onStart }) {
  if (!recommended) {
    return (
      <div className="flex w-full max-w-xl flex-col items-center rounded-3xl border border-brand/20 bg-brand-soft px-6 py-14 text-center">
        <div className="text-3xl">✦</div>
        <h2 className="mt-3 text-[20px] font-semibold text-ink">{t('idle.doneTitle')}</h2>
        <p className="mt-1.5 text-[15px] text-mut">{t('idle.doneSub')}</p>
      </div>
    )
  }
  const { task, mt } = recommended
  const label = getMicrotaskLabel(mt, lang, t)
  return (
    <div className="w-full max-w-xl">
      <div className="mb-5 text-center">
        <h2 className="text-[22px] font-semibold tracking-tight text-ink">{t('idle.title')}</h2>
        <p className="mt-1 text-[14px] text-mut">{t('idle.subtitle')}</p>
      </div>
      <div className="notes-card rounded-[28px] p-8 text-center">
        <span className="inline-flex rounded-full bg-brand-soft px-3.5 py-1 text-[13px] font-medium text-brand-deep">
          {t('idle.recommend')}
        </span>
        <div className="mt-5 text-[14px] font-medium text-mut">{task.name}</div>
        <div className="mt-1.5 text-[21px] font-semibold leading-snug tracking-tight text-ink">
          {label}
        </div>
        <div className="mt-2 text-[13px] text-mut">{t('idle.hint15')}</div>
        <motion.button
          type="button"
          onClick={() => onStart(task, mt, 'focus15')}
          whileTap={{ scale: 0.96 }}
          transition={spring}
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(47,111,98,0.6)] hover:bg-brand-deep"
        >
          <Play size={16} fill="currentColor" />
          {t('idle.start')}
        </motion.button>
      </div>
    </div>
  )
}

function TiredView({ t, lang, rows, onToggle, onStart }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-warn/25 bg-warn-soft px-6 py-12 text-center">
        <p className="text-[15px] text-ink-soft">{t('idle.doneSub')}</p>
      </div>
    )
  }
  return (
    <div className="notes-card rounded-2xl p-4 sm:p-6">
      <div className="space-y-2.5">
        {rows.map(({ task, mt }) => (
          <MicrotaskRow
            key={mt.id}
            t={t}
            lang={lang}
            task={task}
            mt={mt}
            showDate={false}
            showTaskName
            onToggle={onToggle}
            onStart={onStart}
          />
        ))}
      </div>
    </div>
  )
}
