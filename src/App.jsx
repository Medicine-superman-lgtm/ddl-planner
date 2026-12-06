import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TopNav } from './components/TopNav.jsx'
import { FullView } from './components/FullView.jsx'
import { TiredView } from './components/TiredView.jsx'
import { IdleView } from './components/IdleView.jsx'
import { PomodoroOverlay } from './components/PomodoroOverlay.jsx'
import { TaskForm } from './components/TaskForm.jsx'
import { AiSettingsModal } from './components/AiSettingsModal.jsx'
import { AboutModal } from './components/AboutModal.jsx'
import { makeT, OFFICIAL_SIGNATURE } from './lib/i18n'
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
  createSimpleManualTask,
  rescheduleAllWithStrategy,
  autoRebalanceOverdue,
  deferTodayToFuture,
  deferExcessToday,
  computePriority,
  todayStats,
  getRecommendedQueue,
  getMicrotaskLabel,
} from './lib/decompose'
import { todayStr } from './lib/dates'

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [tasks, setTasks] = useState(loadTasks)
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [aiConfig, setAiConfig] = useState(loadAiConfig)
  const [quota, setQuota] = useState(getFreeQuota)
  const [formOpen, setFormOpen] = useState(false)
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [pomodoro, setPomodoro] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const lang = settings.lang || 'cn'
  const energy = settings.energy || 'full'
  const strategy = settings.strategy || 'balanced'
  const sortBy = settings.sortBy || 'deadline'
  const dailyMinutes = settings.dailyMinutes || 90
  const hasByok = hasCustomKey(aiConfig)
  const t = makeT(lang)

  const showToast = (msg) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3400)
  }

  // 首次打开自动预置 3 个真实项目示例
  useEffect(() => {
    const cur = loadSettings()
    if (!cur.initialized) {
      const samples = buildSamples()
      saveTasks(samples)
      setTasks(samples)
      setSelectedTaskId(samples[0]?.id || null)
      const next = { ...cur, initialized: true }
      saveSettings(next)
      setSettings(next)
      return
    }
    const existing = loadTasks()
    const { tasks: rebalanced, movedCount } = autoRebalanceOverdue(
      existing,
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

  const stats = useMemo(() => todayStats(tasks), [tasks])

  // 微累视图数据：今日最优先短时队列 + 今日已完成列表
  const { priorityQueue, doneTodayRows } = useMemo(() => {
    const today = todayStr()
    const todayQueue = getRecommendedQueue(sortedTasks, strategy, { todayOnly: true })
    const allQueue =
      todayQueue.length > 0 ? todayQueue : getRecommendedQueue(sortedTasks, strategy)

    const doneRows = []
    for (const tk of sortedTasks) {
      for (const m of tk.microtasks) {
        if (m.completed && m.dueDate && m.dueDate <= today) {
          doneRows.push({ task: tk, mt: m })
        }
      }
    }
    return { priorityQueue: allQueue, doneTodayRows: doneRows }
  }, [sortedTasks, strategy])

  // 摆烂视图推荐池（按当前排期节奏排列）
  const idleQueue = useMemo(() => {
    const qToday = getRecommendedQueue(sortedTasks, strategy, { todayOnly: true })
    return qToday.length > 0 ? qToday : getRecommendedQueue(sortedTasks, strategy)
  }, [sortedTasks, strategy])

  const setEnergy = (e) => setSettings((s) => ({ ...s, energy: e }))
  const toggleLang = () =>
    setSettings((s) => ({ ...s, lang: s.lang === 'cn' ? 'en' : 'cn' }))
  const toggleSort = () =>
    setSettings((s) => ({
      ...s,
      sortBy: s.sortBy === 'deadline' ? 'priority' : 'deadline',
    }))

  const changeDaily = (hours) => {
    const minutes = Math.round(hours * 60)
    setSettings((s) => ({ ...s, dailyMinutes: minutes }))
  }

  const changeStrategy = (next) => {
    setSettings((s) => ({ ...s, strategy: next }))
    setTasks((ts) => rescheduleAllWithStrategy(ts, next))
    showToast(t('toast.rhythmChanged', { name: t('strategy.' + next) }))
  }

  const handleDeferExcess = () => {
    const res = deferExcessToday(tasks, dailyMinutes, strategy)
    if (res.movedCount > 0) {
      setTasks(res.tasks)
      showToast(t('toast.deferExcess', { n: res.movedCount, m: res.movedMinutes }))
    }
  }

  const handleDeferTaskToday = (taskId) => {
    let movedDays = 0
    let movedCount = 0
    setTasks((ts) =>
      ts.map((tk) => {
        if (tk.id !== taskId) return tk
        const res = deferTodayToFuture(tk, strategy)
        movedDays = res.daysLeft || 1
        movedCount = res.deferredCount || 0
        return res.task
      }),
    )
    if (movedCount > 0) {
      showToast(t('toast.deferredTask', { d: movedDays }))
    }
  }

  const toggleMicrotask = (taskId, microtaskId) => {
    setTasks((ts) =>
      ts.map((tk) =>
        tk.id !== taskId
          ? tk
          : {
              ...tk,
              microtasks: tk.microtasks.map((m) =>
                m.id !== microtaskId
                  ? m
                  : {
                      ...m,
                      completed: !m.completed,
                      elapsed: m.completed ? 0 : m.buffered,
                    },
              ),
            },
      ),
    )
  }

  const completeSingleItem = (taskId, microtaskId) => {
    setTasks((ts) =>
      ts.map((tk) =>
        tk.id !== taskId
          ? tk
          : {
              ...tk,
              microtasks: tk.microtasks.map((m) =>
                m.id !== microtaskId
                  ? m
                  : { ...m, completed: true, elapsed: m.buffered },
              ),
            },
      ),
    )
    setPomodoro(null)
    showToast(t('idle.doneToast'))
  }

  const deleteTask = (taskId) => {
    setTasks((ts) => {
      const next = ts.filter((x) => x.id !== taskId)
      if (selectedTaskId === taskId) {
        setSelectedTaskId(next[0]?.id || null)
      }
      return next
    })
  }

  const startFocus = (task, mt, forceMinutes = null) => {
    setPomodoro({
      taskId: task.id,
      microtaskId: mt.id,
      taskName: task.name,
      microtaskLabel: getMicrotaskLabel(mt, lang, t),
      minutes: forceMinutes || mt.nominal || 15,
    })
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

  const handleSubmitTask = async (data) => {
    setSubmitting(true)
    try {
      if (data.mode === 'manual') {
        const created = createSimpleManualTask({
          name: data.name,
          type: data.type,
          deadline: data.deadline,
          importance: data.importance,
          strategy,
          stepsText: data.stepsText,
          dailyMinutes,
        })
        setTasks((ts) => [created, ...ts])
        setSelectedTaskId(created.id)
        setFormOpen(false)
        showToast(t('toast.manualCreated'))
        return { ok: true }
      }

      const result = await decomposeWithAi({
        name: data.name,
        type: data.type,
        deadline: data.deadline,
        importance: data.importance,
        strategy,
        dailyMinutes,
        lang,
        description: data.description,
        extractedFileText: data.extractedFileText,
        images: data.images,
        attachmentNames: data.attachmentNames,
      })
      if (result.quota) setQuota(result.quota)
      if (!result.ok) return result

      setTasks((ts) => [result.task, ...ts])
      setSelectedTaskId(result.task.id)
      setFormOpen(false)
      showToast(result.visionFallback ? t('toast.visionFallback') : t('toast.aiCreated'))
      return { ok: true }
    } finally {
      setSubmitting(false)
    }
  }

  const restoreSamples = () => {
    const samples = buildSamples()
    setTasks(samples)
    setSelectedTaskId(samples[0]?.id || null)
    showToast(t('toast.sampleRestored'))
  }

  const clearAllTasks = () => {
    setTasks([])
    setSelectedTaskId(null)
    showToast(t('toast.cleared'))
  }

  const openNewForm = () => {
    setQuota(getFreeQuota())
    setFormOpen(true)
  }

  return (
    <div className=" flex min-h-screen flex-col">
      <TopNav
        t={t}
        energy={energy}
        onEnergyChange={setEnergy}
        stats={stats}
        dailyMinutes={dailyMinutes}
        strategy={strategy}
        onDailyChange={changeDaily}
        onStrategyChange={changeStrategy}
        onDeferExcess={handleDeferExcess}
        onNewTask={openNewForm}
        hasByok={hasByok}
        quota={quota}
        onOpenAiSettings={() => setAiModalOpen(true)}
        onToggleLang={toggleLang}
        onOpenAbout={() => setAboutOpen(true)}
        onRestoreSample={restoreSamples}
        onClearAll={clearAllTasks}
      />

      {/* 底部深灰圆角轻提示胶囊 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="v5-toast"
            initial={{ opacity: 0, y: 14, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 8, x: '-50%' }}
            transition={spring}
            className="fixed bottom-7 left-1/2 z-[60] max-w-[90vw] rounded-full bg-[#252B27]/95 px-5 py-2.5 text-center text-[13.5px] font-medium text-white shadow-lg backdrop-blur"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 主内容视图 */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        <AnimatePresence mode="wait" initial={false}>
          {tasks.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={ease}
              className="mx-auto max-w-lg pt-8"
            >
              <div className="notes-card rounded-[32px] px-8 py-14 text-center">
                <h2 className="text-[20px] font-semibold tracking-tight text-ink">
                  {t('empty.title')}
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-mut">{t('empty.desc')}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={openNewForm}
                    className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-brand-deep"
                  >
                    {t('empty.new')}
                  </button>
                  <button
                    type="button"
                    onClick={restoreSamples}
                    className="rounded-full border border-black/[0.08] bg-white px-6 py-2.5 text-[14px] font-medium text-ink-soft transition hover:bg-fog"
                  >
                    {t('empty.sample')}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : energy === 'idle' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={spring}
              className="flex min-h-[54vh] items-center justify-center py-4"
            >
              <IdleView
                t={t}
                lang={lang}
                queue={idleQueue}
                onStart15={(tk, mt) => startFocus(tk, mt, 15)}
                onCompleteItem={completeSingleItem}
              />
            </motion.div>
          ) : energy === 'tired' ? (
            <motion.div
              key="tired"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={ease}
              className="py-2"
            >
              <TiredView
                t={t}
                lang={lang}
                priorityRows={priorityQueue}
                doneTodayRows={doneTodayRows}
                onToggleMicrotask={toggleMicrotask}
                onStartFocus={(tk, mt) => startFocus(tk, mt)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="full"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={ease}
            >
              <FullView
                t={t}
                lang={lang}
                tasks={sortedTasks}
                selectedId={selectedTaskId}
                sortBy={sortBy}
                onSelectTask={setSelectedTaskId}
                onToggleSort={toggleSort}
                onToggleMicrotask={toggleMicrotask}
                onStartFocus={(tk, mt) => startFocus(tk, mt)}
                onDeferTaskToday={handleDeferTaskToday}
                onDeleteTask={deleteTask}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 作品首页底部：完整展示比赛官方统一中英双语署名（逐字一致，克制留白） */}
      <footer className="mx-auto w-full max-w-5xl px-4 pb-10 pt-14 text-center sm:px-6">
        <div className="mx-auto max-w-xl border-t border-line/80 pt-6 text-[12px] leading-relaxed text-mut">
          <div className="font-medium text-ink-soft">{OFFICIAL_SIGNATURE.zhTitle}</div>
          <div>{OFFICIAL_SIGNATURE.zhOrg}</div>
          <div className="mt-1.5 font-medium text-ink-soft">{OFFICIAL_SIGNATURE.enTitle}</div>
          <div>{OFFICIAL_SIGNATURE.enLine1}</div>
          <div>{OFFICIAL_SIGNATURE.enLine2}</div>
          <div>{OFFICIAL_SIGNATURE.enLine3}</div>
        </div>
      </footer>

      <AnimatePresence>
        {formOpen && (
          <TaskForm
            key="task-form"
            t={t}
            strategy={strategy}
            hasByok={hasByok}
            quota={quota}
            submitting={submitting}
            onOpenAiSettings={() => setAiModalOpen(true)}
            onCancel={() => setFormOpen(false)}
            onSubmit={handleSubmitTask}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aiModalOpen && (
          <AiSettingsModal
            key="ai-modal"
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
        {aboutOpen && (
          <AboutModal key="about-modal" t={t} onClose={() => setAboutOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pomodoro && (
          <PomodoroOverlay
            key="pomodoro"
            t={t}
            pomodoro={pomodoro}
            onClose={() => setPomodoro(null)}
            onCompleteTask={completeSingleItem}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
