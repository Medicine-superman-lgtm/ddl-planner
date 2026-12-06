import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Loader2, FileText, Info } from 'lucide-react'
import { TYPES, IMPORTANCES } from '../lib/decompose'
import {
  ACCEPT_ATTR,
  MAX_FILES,
  processReferenceFile,
  packFilesForAi,
} from '../lib/files'
import { SAMPLE_SYLLABUS_TEXT } from '../lib/seed'
import { todayStr, addDays } from '../lib/dates'
import { spring, ease } from '../lib/motion'
import { SegmentedControl } from './SegmentedControl.jsx'
import { AutoHeight } from './AutoHeight.jsx'

export function TaskForm({
  t,
  strategy,
  hasByok,
  quota,
  submitting,
  onOpenAiSettings,
  onCancel,
  onSubmit,
}) {
  const [mode, setMode] = useState('ai')
  const [name, setName] = useState('')
  const [type, setType] = useState('exam')
  const [deadline, setDeadline] = useState(addDays(todayStr(), 6))
  const [importance, setImportance] = useState('high')

  // AI 模式字段
  const [description, setDescription] = useState('')
  const [sampleApplied, setSampleApplied] = useState(false)
  const [files, setFiles] = useState([])
  const [fileBusy, setFileBusy] = useState(false)
  const [fileErr, setFileErr] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef(null)
  const [aiFailed, setAiFailed] = useState(false)

  // 手动极简模式字段
  const [manualText, setManualText] = useState('')

  const [error, setError] = useState('')

  const noQuota = !hasByok && quota.remaining <= 0
  const showAiNotice = mode === 'ai' && (noQuota || aiFailed)

  const switchMode = (m) => {
    setMode(m)
    setError('')
    setAiFailed(false)
  }

  const insertSampleSyllabus = (e) => {
    e.stopPropagation()
    if (!name.trim()) {
      setName('计算机网络期末冲刺复习')
      setType('exam')
    }
    setDescription(SAMPLE_SYLLABUS_TEXT)
    setSampleApplied(true)
  }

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || fileBusy) return
    const nm = name.trim()
    if (!nm) return setError(t('form.error.name'))
    if (deadline < todayStr()) return setError(t('form.error.deadline'))

    if (mode === 'manual') {
      const hasLines = manualText
        .split(/\r?\n/)
        .some((l) => l.trim().length > 0)
      if (!hasLines) return setError(t('form.manual.error'))
    } else if (noQuota) {
      setAiFailed(true)
      return
    }

    setError('')
    setAiFailed(false)

    const packed =
      mode === 'ai'
        ? packFilesForAi(files)
        : { extractedFileText: '', images: [], attachmentNames: [] }

    const res = await onSubmit({
      mode,
      name: nm,
      type,
      deadline,
      importance,
      strategy,
      description: mode === 'ai' ? description.trim() : '',
      extractedFileText: packed.extractedFileText,
      images: packed.images,
      attachmentNames: packed.attachmentNames,
      stepsText: manualText,
    })

    if (res && res.ok === false) {
      setAiFailed(true)
    }
  }

  const inputCls =
    'w-full rounded-2xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[14.5px] text-ink outline-none transition placeholder:text-mut/70 focus:border-brand focus:ring-2 focus:ring-brand/15'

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
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={spring}
        className="sheet-shadow max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-6 sm:rounded-[28px] sm:p-7"
      >
        {/* 标题行 */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18.5px] font-semibold tracking-tight text-ink">
            {t('form.title')}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-fog hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {/* 顶部双模式胶囊切换 */}
        <SegmentedControl
          id="v5-form-mode"
          ariaLabel="breakdown mode"
          value={mode}
          onChange={switchMode}
          className="mb-5"
          options={[
            { value: 'ai', label: t('form.mode.ai') },
            { value: 'manual', label: t('form.mode.manual') },
          ]}
        />

        {/* 任务名称 */}
        <div className="mb-4">
          <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
            {t('form.name')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('form.name.placeholder')}
            className={inputCls}
          />
        </div>

        {/* 两栏并排：任务类型下拉框 + 截止日期 */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('form.type')}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={inputCls + ' cursor-pointer'}
            >
              {TYPES.map((ty) => (
                <option key={ty} value={ty}>
                  {t('form.type.' + ty)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('form.deadline')}
            </label>
            <input
              type="date"
              value={deadline}
              min={todayStr()}
              onChange={(e) => setDeadline(e.target.value)}
              className={inputCls + ' tabular-nums'}
            />
          </div>
        </div>

        {/* 轻重缓急三选一 */}
        <div className="mb-5">
          <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
            {t('form.priority')}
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
                    'rounded-2xl border py-2 text-[13.5px] font-medium transition ' +
                    (active
                      ? 'border-brand/40 bg-brand-soft font-semibold text-brand'
                      : 'border-black/[0.07] bg-fog/60 text-ink-soft hover:bg-fog')
                  }
                >
                  {t('importance.' + imp)}
                </button>
              )
            })}
          </div>
        </div>

        {/* AI 智能拆解 / 手动极简拆解 动态区域 */}
        <AutoHeight>
          <AnimatePresence mode="wait" initial={false}>
            {mode === 'ai' ? (
              <motion.div
                key="ai-pane"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="pb-1"
              >
                <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  {t('form.ai.bgLabel')}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value)
                    if (sampleApplied) setSampleApplied(false)
                  }}
                  placeholder={t('form.ai.bgPlaceholder')}
                  className={inputCls + ' resize-none text-[13.5px] leading-relaxed'}
                />

                {/* 虚线文件上传条：左可附考纲截图或 PDF，右附上示例考纲快捷按钮 */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPT_ATTR}
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                />
                <div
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
                    'mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed px-3.5 py-2.5 transition ' +
                    (dragging
                      ? 'border-brand bg-brand-soft/60'
                      : 'border-black/15 bg-fog/60 hover:border-brand/35')
                  }
                >
                  <button
                    type="button"
                    disabled={fileBusy || files.length >= MAX_FILES}
                    onClick={() => fileInputRef.current?.click()}
                    className="text-left text-[13px] font-medium text-ink-soft transition hover:text-ink disabled:opacity-50"
                  >
                    {fileBusy ? t('form.ai.processing') : t('form.ai.attachHint')}
                  </button>

                  <button
                    type="button"
                    onClick={insertSampleSyllabus}
                    className="rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand transition hover:bg-brand hover:text-white"
                  >
                    {sampleApplied ? t('form.ai.sampleApplied') : t('form.ai.sampleSyllabus')}
                  </button>
                </div>

                {fileErr && (
                  <p className="mt-1.5 text-[12px] font-medium text-danger">{fileErr}</p>
                )}

                {files.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">
                    {files.map((f) => (
                      <li
                        key={f.id}
                        className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2 text-[12.5px]"
                      >
                        {f.kind === 'image' ? (
                          <img
                            src={f.dataUrl}
                            alt={f.name}
                            className="h-8 w-8 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <FileText size={16} className="shrink-0 text-brand" />
                        )}
                        <span className="min-w-0 flex-1 truncate font-medium text-ink">
                          {f.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                          {f.kind === 'image'
                            ? t('ai.files.statusImage')
                            : t('ai.files.statusText', { n: f.charCount || 0 })}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFile(f.id)}
                          className="text-mut hover:text-danger"
                        >
                          <X size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {/* 底部状态行：免费额度 + 配置 Key */}
                <div className="mt-3 flex items-center justify-between px-1 text-[12.5px] text-mut">
                  <span className="tabular-nums">
                    {hasByok
                      ? t('form.ai.byokActive')
                      : t('form.ai.quotaLeft', {
                          remain: quota.remaining,
                          limit: quota.limit,
                        })}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenAiSettings}
                    className="font-semibold text-brand hover:underline"
                  >
                    {t('form.ai.configKey')}
                  </button>
                </div>

                {showAiNotice && (
                  <div className="mt-3 rounded-2xl border border-warn/20 bg-warn-soft px-4 py-3 text-[12.5px] leading-relaxed text-ink-soft">
                    <div className="flex items-start gap-2">
                      <Info size={15} className="mt-0.5 shrink-0 text-warn" />
                      <span>{t('form.ai.unavailable')}</span>
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => switchMode('manual')}
                        className="rounded-full bg-brand px-3.5 py-1 text-[12px] font-semibold text-white transition hover:bg-brand-deep"
                      >
                        {t('form.ai.switchManual')}
                      </button>
                      <button
                        type="button"
                        onClick={onOpenAiSettings}
                        className="rounded-full border border-black/[0.08] bg-white px-3 py-1 text-[12px] font-medium text-ink-soft"
                      >
                        {t('form.ai.configKey')}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="manual-pane"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="pb-1"
              >
                <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                  {t('form.manual.label')}
                </label>
                <textarea
                  rows={5}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder={t('form.manual.placeholder')}
                  className={inputCls + ' resize-none text-[14px] leading-relaxed'}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </AutoHeight>

        {error && (
          <p className="mt-3 rounded-xl bg-danger-soft px-3.5 py-2 text-[13px] text-danger">
            {error}
          </p>
        )}

        {/* 右下角操作：取消 + 生成无压计划 */}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded-full border border-black/[0.08] bg-fog/70 px-5 py-2.5 text-[14px] font-medium text-ink-soft transition hover:bg-line/70 hover:text-ink"
          >
            {t('form.cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting || fileBusy}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-brand-deep disabled:opacity-55"
          >
            {submitting && <Loader2 size={15} className="animate-spin" />}
            <span>{submitting ? t('form.submitting') : t('form.submit')}</span>
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
