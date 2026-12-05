import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X,
  Loader2,
  Minus,
  Plus,
  Trash2,
  Sparkles,
  Info,
  Upload,
  FileText,
} from 'lucide-react'
import { TYPES, IMPORTANCES, MAX_PHASES, availableMinutes } from '../lib/decompose'
import {
  ACCEPT_ATTR,
  MAX_FILES,
  processReferenceFile,
  packFilesForAi,
} from '../lib/files'
import { TYPE_ICONS, PHASE_COLORS } from '../lib/meta'
import { todayStr, addDays, daysBetween } from '../lib/dates'
import { fmtMinutes, uid } from '../lib/format'
import { spring, ease } from '../lib/motion'
import { SegmentedControl } from './SegmentedControl.jsx'
import { AutoHeight } from './AutoHeight.jsx'
import { PhaseBar } from './PhaseBar.jsx'

// 把 100 平均分给 n 个阶段（余数依次补给前几项）
function equalize(list) {
  const n = list.length
  const base = Math.floor(100 / n)
  const extra = 100 - base * n
  return list.map((p, i) => ({ ...p, weight: base + (i < extra ? 1 : 0) }))
}

export function TaskForm({
  t,
  lang,
  strategy,
  hasByok,
  quota,
  submitting,
  dailyHours,
  onDailyChange,
  onOpenAiSettings,
  onCancel,
  onSubmit,
}) {
  const [mode, setMode] = useState('ai')
  const [name, setName] = useState('')
  const [type, setType] = useState('paper')
  const [importance, setImportance] = useState('high')
  const [deadline, setDeadline] = useState(addDays(todayStr(), 7))
  const [hours, setHours] = useState(dailyHours)
  const [phases, setPhases] = useState(() =>
    equalize([1, 2, 3].map((n) => ({ id: uid(), name: t('manual.phaseDefault', { n }), weight: 0 }))),
  )
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState([])
  const [fileBusy, setFileBusy] = useState(false)
  const [fileErr, setFileErr] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef(null)
  const [error, setError] = useState('')
  const [aiFailed, setAiFailed] = useState(false)

  const total = phases.reduce((s, p) => s + p.weight, 0)
  const namesOk = phases.every((p) => p.name.trim().length > 0)
  const manualValid = total === 100 && namesOk && phases.length > 0
  const noQuota = !hasByok && quota.remaining <= 0
  const showAiNotice = mode === 'ai' && (noQuota || aiFailed)

  const days = Math.max(1, daysBetween(todayStr(), deadline) + 1)
  const totalMin = useMemo(
    () => availableMinutes(deadline < todayStr() ? todayStr() : deadline, hours * 60),
    [deadline, hours],
  )

  const changeHours = (delta) => {
    const next = Math.min(12, Math.max(0.5, Math.round((hours + delta) * 2) / 2))
    setHours(next)
    onDailyChange(next)
  }

  const switchMode = (m) => {
    setMode(m)
    setAiFailed(false)
    setError('')
  }

  const setWeight = (id, v) => {
    const n = Math.min(100, Math.max(0, Math.round(Number(v) || 0)))
    setPhases((ps) => ps.map((p) => (p.id === id ? { ...p, weight: n } : p)))
  }
  const setPhaseName = (id, v) =>
    setPhases((ps) => ps.map((p) => (p.id === id ? { ...p, name: v } : p)))
  const addPhase = () =>
    setPhases((ps) =>
      ps.length >= MAX_PHASES
        ? ps
        : [...ps, { id: uid(), name: t('manual.phaseDefault', { n: ps.length + 1 }), weight: 0 }],
    )
  const removePhase = (id) => setPhases((ps) => (ps.length <= 1 ? ps : ps.filter((p) => p.id !== id)))

  const handleFilesSelected = async (rawList) => {
    const incoming = Array.from(rawList || [])
    if (incoming.length === 0) return
    setFileErr('')

    const slotsLeft = MAX_FILES - files.length
    if (slotsLeft <= 0 || incoming.length > slotsLeft) {
      setFileErr(t('ai.files.errLimit'))
      if (slotsLeft <= 0) return
    }

    const toProcess = incoming.slice(0, Math.max(0, slotsLeft))
    setFileBusy(true)
    try {
      const processed = []
      for (const file of toProcess) {
        try {
          const item = await processReferenceFile(file)
          processed.push(item)
        } catch (err) {
          if (err?.message === 'FILE_TOO_LARGE') setFileErr(t('ai.files.errSize'))
          else if (err?.message === 'UNSUPPORTED_TYPE') setFileErr(t('ai.files.errType'))
          else setFileErr(t('ai.files.errParse'))
        }
      }
      if (processed.length > 0) {
        setFiles((prev) => [...prev, ...processed].slice(0, MAX_FILES))
      }
    } finally {
      setFileBusy(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeFile = (id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
    setFileErr('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (submitting || fileBusy) return
    const nm = name.trim()
    if (!nm) return setError(t('form.error.name'))
    if (deadline < todayStr()) return setError(t('form.error.deadline'))
    if (mode === 'manual' && !manualValid) return setError(t('manual.invalid'))
    if (mode === 'ai' && noQuota) return setAiFailed(true)
    setError('')
    setAiFailed(false)
    const packed = mode === 'ai' ? packFilesForAi(files) : { extractedFileText: '', images: [], attachmentNames: [] }
    const res = await onSubmit({
      mode,
      name: nm,
      type,
      deadline,
      importance,
      strategy,
      dailyHours: hours,
      description: mode === 'ai' ? description.trim() : '',
      extractedFileText: packed.extractedFileText,
      images: packed.images,
      attachmentNames: packed.attachmentNames,
      phases: phases.map((p) => ({ ...p, name: p.name.trim() })),
    })
    if (res && res.ok === false) setAiFailed(true)
  }

  const inputCls =
    'w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-mut/70 focus:border-brand focus:ring-2 focus:ring-brand/15'

  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/20 p-0 backdrop-blur-md sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      onClick={() => !submitting && onCancel()}
    >
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={spring}
        className="sheet-shadow max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-5 sm:rounded-[28px] sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[19px] font-semibold tracking-tight text-ink">{t('form.title')}</h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-fog hover:text-ink disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">{t('form.name')}</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('form.name.placeholder')}
          className={inputCls + ' mb-5'}
        />

        <label className="mb-2 block text-[13px] font-medium text-ink-soft">{t('form.type')}</label>
        <div className="mb-5 grid grid-cols-2 gap-2">
          {TYPES.map((ty) => {
            const Icon = TYPE_ICONS[ty]
            const active = type === ty
            return (
              <button
                type="button"
                key={ty}
                onClick={() => setType(ty)}
                className={
                  'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition ' +
                  (active
                    ? 'border-brand/50 bg-brand-soft text-brand-deep'
                    : 'border-black/[0.07] bg-paper text-ink-soft hover:border-brand/30')
                }
              >
                <Icon size={15} className={active ? 'text-brand' : 'text-mut'} />
                <span className="truncate">{t('form.type.' + ty)}</span>
              </button>
            )
          })}
        </div>

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('form.deadline')}
            </label>
            <input
              type="date"
              value={deadline}
              min={todayStr()}
              onChange={(e) => setDeadline(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('form.daily')}
            </label>
            <div className="flex items-center justify-between rounded-xl border border-black/[0.08] bg-white px-2 py-1.5">
              <button
                type="button"
                aria-label="decrease"
                onClick={() => changeHours(-0.5)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-fog text-ink-soft transition hover:text-ink"
              >
                <Minus size={14} />
              </button>
              <span className="text-[15px] font-semibold text-ink">
                {hours}
                {t('form.hours')}
              </span>
              <button
                type="button"
                aria-label="increase"
                onClick={() => changeHours(0.5)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-fog text-ink-soft transition hover:text-ink"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-2 block text-[13px] font-medium text-ink-soft">
            {t('importance.label')}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {IMPORTANCES.map((imp) => {
              const active = importance === imp
              return (
                <button
                  key={imp}
                  type="button"
                  onClick={() => setImportance(imp)}
                  className={
                    'rounded-xl border py-2 text-[14px] font-medium transition ' +
                    (active
                      ? 'border-brand/50 bg-brand-soft text-brand-deep'
                      : 'border-black/[0.07] bg-paper text-ink-soft hover:border-brand/30')
                  }
                >
                  {t('importance.' + imp)}
                </button>
              )
            })}
          </div>
        </div>

        {/* 拆解模式：苹果式分段控件 */}
        <SegmentedControl
          id="mode"
          ariaLabel="mode"
          value={mode}
          onChange={switchMode}
          className="mb-4"
          options={[
            { value: 'ai', label: t('form.mode.ai') },
            { value: 'manual', label: t('form.mode.manual') },
          ]}
        />

        <AutoHeight>
          <AnimatePresence mode="wait" initial={false}>
            {mode === 'ai' ? (
              <motion.div
                key="ai"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="pb-1"
              >
                <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft/70 px-4 py-3 text-[13px] leading-relaxed text-brand-deep">
                  <Sparkles size={15} className="mt-0.5 shrink-0 text-brand" />
                  <span>{t('form.ai.desc')}</span>
                </div>

                {/* 任务详细描述（选填） */}
                <div className="mt-4">
                  <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                    {t('ai.desc.label')}
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('ai.desc.placeholder')}
                    className={inputCls + ' resize-none text-[14px] leading-relaxed'}
                  />
                </div>

                {/* 参考文件上传区（选填，支持拖拽与点击） */}
                <div className="mt-4">
                  <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                    {t('ai.files.label')}
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPT_ATTR}
                    onChange={(e) => handleFilesSelected(e.target.files)}
                    className="hidden"
                  />
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => !fileBusy && files.length < MAX_FILES && fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !fileBusy && files.length < MAX_FILES) {
                        e.preventDefault()
                        fileInputRef.current?.click()
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      if (files.length < MAX_FILES) setDragging(true)
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      setDragging(false)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setDragging(false)
                      if (e.dataTransfer?.files?.length) {
                        handleFilesSelected(e.dataTransfer.files)
                      }
                    }}
                    className={
                      'flex flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-4 text-center transition ' +
                      (files.length >= MAX_FILES
                        ? 'cursor-not-allowed border-line bg-fog/50 opacity-60'
                        : dragging
                          ? 'cursor-pointer border-brand bg-brand-soft/60'
                          : 'cursor-pointer border-black/15 bg-paper hover:border-brand/45 hover:bg-brand-soft/25')
                    }
                  >
                    {fileBusy ? (
                      <div className="flex items-center gap-2 text-[13px] font-medium text-brand-deep">
                        <Loader2 size={15} className="animate-spin" />
                        <span>{t('ai.files.processing')}</span>
                      </div>
                    ) : (
                      <>
                        <Upload size={17} className="mb-1.5 text-mut" />
                        <div className="text-[13.5px] font-medium text-ink-soft">
                          {t('ai.files.drop')}
                        </div>
                        <div className="mt-1 text-[12px] text-mut">{t('ai.files.formats')}</div>
                      </>
                    )}
                  </div>

                  {fileErr && (
                    <p className="mt-2 text-[12.5px] font-medium text-danger">{fileErr}</p>
                  )}

                  {/* 已选文件预览列表（Framer Motion 弹簧进出场） */}
                  <ul className="mt-2.5 space-y-2">
                    <AnimatePresence initial={false}>
                      {files.map((f) => (
                        <motion.li
                          key={f.id}
                          layout
                          initial={{ opacity: 0, scale: 0.96, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          transition={spring}
                          className="flex items-center gap-3 rounded-xl border border-black/[0.07] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                        >
                          {f.kind === 'image' ? (
                            <img
                              src={f.dataUrl}
                              alt={f.name}
                              className="h-10 w-10 shrink-0 rounded-lg border border-black/[0.06] object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                              <FileText size={18} />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13.5px] font-medium text-ink">
                              {f.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <span className="inline-flex rounded-full bg-brand-soft/80 px-2 py-0.5 text-[11px] font-medium text-brand-deep">
                                {f.kind === 'image'
                                  ? t('ai.files.statusImage')
                                  : f.charCount > 0
                                    ? t('ai.files.statusText', { n: f.charCount })
                                    : t('ai.files.statusTextEmpty')}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(f.id)}
                            title={t('ai.files.remove')}
                            aria-label={t('ai.files.remove')}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-mut transition hover:bg-danger-soft hover:text-danger"
                          >
                            <X size={15} />
                          </button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-fog/70 px-3.5 py-2.5 text-[12.5px] text-ink-soft">
                  <span className="leading-snug">
                    {hasByok
                      ? t('ai.quota.byokBanner')
                      : noQuota
                        ? t('ai.quota.exhaustedBanner', { limit: quota.limit })
                        : t('ai.quota.freeBanner', { remain: quota.remaining, limit: quota.limit })}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenAiSettings}
                    className="shrink-0 font-semibold text-brand-deep hover:underline"
                  >
                    {t('ai.quota.configure')}
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {showAiNotice && (
                    <motion.div
                      key="notice"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mt-3 rounded-2xl border border-warn/20 bg-warn-soft/80 px-4 py-3.5"
                    >
                      <div className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-soft">
                        <Info size={15} className="mt-0.5 shrink-0 text-warn" />
                        <span>{t('ai.unavailable')}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => switchMode('manual')}
                          className="rounded-full bg-brand px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-brand-deep"
                        >
                          {t('ai.switchManual')}
                        </button>
                        <button
                          type="button"
                          onClick={onOpenAiSettings}
                          className="rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink-soft transition hover:text-ink"
                        >
                          {t('header.aiSettings')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div
                key="manual"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="pb-1"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink-soft">{t('manual.title')}</span>
                  <span
                    className={
                      'text-[13px] font-semibold ' + (total === 100 ? 'text-brand-deep' : 'text-danger')
                    }
                  >
                    {t('manual.total', { n: total })}
                  </span>
                </div>

                <PhaseBar phases={phases} total={total} />

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px] text-mut">
                  <span>
                    {t('manual.budget', {
                      days,
                      h: `${hours}${t('form.hours')}`,
                      total: fmtMinutes(totalMin, lang),
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhases((ps) => equalize(ps))}
                    className="shrink-0 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-[12px] font-semibold text-brand-deep transition hover:bg-brand-soft/70"
                  >
                    {t('manual.equalize')}
                  </button>
                </div>

                <ul className="mt-3.5 space-y-2.5">
                  <AnimatePresence initial={false}>
                    {phases.map((p, i) => (
                      <motion.li
                        key={p.id}
                        layout
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={spring}
                        className="rounded-2xl border border-black/[0.07] bg-paper p-3"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: PHASE_COLORS[i % PHASE_COLORS.length] }}
                          />
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => setPhaseName(p.id, e.target.value)}
                            placeholder={t('manual.ph.' + type)}
                            className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-mut/70"
                          />
                          <div className="flex shrink-0 items-center rounded-lg border border-black/[0.08] bg-white px-2 py-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={p.weight}
                              onChange={(e) => setWeight(p.id, e.target.value)}
                              className="w-10 bg-transparent text-right text-[14px] font-semibold text-ink outline-none"
                            />
                            <span className="ml-0.5 text-[13px] text-mut">%</span>
                          </div>
                          <button
                            type="button"
                            title={t('manual.remove')}
                            aria-label={t('manual.remove')}
                            disabled={phases.length <= 1}
                            onClick={() => removePhase(p.id)}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-mut transition hover:bg-danger-soft hover:text-danger disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={p.weight}
                            onChange={(e) => setWeight(p.id, e.target.value)}
                            className="h-1 min-w-0 flex-1 cursor-pointer"
                          />
                          <span className="w-24 shrink-0 text-right text-[12px] text-mut">
                            {t('manual.est', {
                              time: fmtMinutes(Math.round((totalMin * p.weight) / 100), lang),
                            })}
                          </span>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <button
                  type="button"
                  onClick={addPhase}
                  disabled={phases.length >= MAX_PHASES}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-black/15 py-2.5 text-[13px] font-medium text-ink-soft transition hover:border-brand/40 hover:text-brand-deep disabled:opacity-40"
                >
                  <Plus size={14} />
                  {t('manual.add')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </AutoHeight>

        <AnimatePresence initial={false}>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="flex-1 rounded-xl border border-black/[0.08] bg-paper py-3 text-[15px] font-medium text-ink-soft transition hover:bg-line/50 disabled:opacity-50"
          >
            {t('form.cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting || fileBusy || (mode === 'ai' && noQuota) || (mode === 'manual' && !manualValid)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-[15px] font-semibold text-white transition hover:bg-brand-deep disabled:opacity-45"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {submitting ? t('ai.submitting') : t('form.submit')}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
