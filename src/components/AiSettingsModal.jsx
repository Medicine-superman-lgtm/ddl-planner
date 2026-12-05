import { useState } from 'react'
import { motion } from 'framer-motion'
import { spring, ease } from '../lib/motion'
import { X, KeyRound, ShieldCheck, Eye, EyeOff, Trash2 } from 'lucide-react'
import { hasCustomKey } from '../lib/ai'

export function AiSettingsModal({ t, config, quota, onSave, onClear, onClose }) {
  const [baseUrl, setBaseUrl] = useState(config.baseUrl || '')
  const [apiKey, setApiKey] = useState(config.apiKey || '')
  const [model, setModel] = useState(config.model || '')
  const [showKey, setShowKey] = useState(false)

  const usingByok = hasCustomKey({ apiKey })

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({ baseUrl, apiKey, model })
  }

  const handleClear = () => {
    setBaseUrl('')
    setApiKey('')
    setModel('')
    onClear()
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 p-0 backdrop-blur-md sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      onClick={onClose}
    >
      <motion.form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={spring}
        className="sheet-shadow max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-6 sm:rounded-[28px]"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <KeyRound size={17} />
            </span>
            <div>
              <h2 className="text-[17px] font-semibold text-ink">{t('ai.modal.title')}</h2>
              <p className="text-[12px] text-mut">{t('ai.modal.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-fog hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {/* 隐私安全承诺提示 */}
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-brand/20 bg-brand-soft/65 px-3.5 py-3 text-[13px] leading-snug text-brand-deep">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" />
          <span>{t('ai.modal.privacy')}</span>
        </div>

        {/* 当前额度 / BYOK 状态 */}
        <div className="mb-4 rounded-xl border border-line bg-fog px-3.5 py-2.5 text-[13px] text-ink-soft">
          {usingByok
            ? t('ai.modal.statusByok')
            : t('ai.modal.statusFree', { remain: quota.remaining, limit: quota.limit })}
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('ai.modal.baseUrl')}
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={t('ai.modal.baseUrl.placeholder')}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[14px] text-ink outline-none transition placeholder:text-mut/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('ai.modal.apiKey')}
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={t('ai.modal.apiKey.placeholder')}
                autoComplete="off"
                className="w-full rounded-xl border border-line bg-paper py-2.5 pl-3.5 pr-10 text-[14px] text-ink outline-none transition placeholder:text-mut/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-mut hover:text-ink"
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              {t('ai.modal.model')}
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={t('ai.modal.model.placeholder')}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[14px] text-ink outline-none transition placeholder:text-mut/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-paper px-4 py-2.5 text-[14px] font-medium text-ink-soft transition hover:border-danger/30 hover:bg-danger-soft/60 hover:text-danger"
          >
            <Trash2 size={14} />
            {t('ai.modal.clear')}
          </button>
          <button
            type="submit"
            className="flex-1 rounded-xl bg-brand py-2.5 text-[14px] font-semibold text-white transition hover:bg-brand-deep"
          >
            {t('ai.modal.save')}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
