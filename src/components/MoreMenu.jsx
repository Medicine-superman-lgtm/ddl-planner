import { useState } from 'react'
import { motion } from 'framer-motion'
import { spring } from '../lib/motion'

export function MoreMenu({
  t,
  hasByok,
  quota,
  onOpenAiSettings,
  onToggleLang,
  onOpenAbout,
  onRestoreSample,
  onClearAll,
  onClose,
}) {
  const [confirmClear, setConfirmClear] = useState(false)

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    onClearAll()
    onClose()
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -4 }}
      transition={spring}
      onClick={(e) => e.stopPropagation()}
      className="popover-shadow absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl p-1.5 text-[13.5px]"
    >
      <button
        type="button"
        onClick={() => {
          onClose()
          onOpenAiSettings()
        }}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-ink transition hover:bg-fog"
      >
        <span>{t('menu.byok')}</span>
        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-brand">
          {hasByok
            ? t('menu.byokConfigured')
            : t('menu.freeBadge', { remain: quota.remaining, limit: quota.limit })}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          onToggleLang()
          onClose()
        }}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-ink transition hover:bg-fog"
      >
        <span>{t('menu.lang')}</span>
        <span className="rounded-full bg-fog px-2 py-0.5 text-[11.5px] font-medium text-ink-soft border border-line">
          {t('menu.langBadge')}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          onClose()
          onOpenAbout()
        }}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-ink transition hover:bg-fog"
      >
        <span>{t('menu.about')}</span>
      </button>

      <div className="my-1.5 border-t border-line/80" />

      <button
        type="button"
        onClick={() => {
          onRestoreSample()
          onClose()
        }}
        className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-ink-soft transition hover:bg-fog hover:text-ink"
      >
        {t('menu.restoreSample')}
      </button>

      <button
        type="button"
        onClick={handleClear}
        className={
          'flex w-full items-center rounded-xl px-3 py-2.5 text-left font-medium transition ' +
          (confirmClear
            ? 'bg-danger text-white'
            : 'text-danger hover:bg-danger-soft/70')
        }
      >
        {confirmClear ? t('menu.clearConfirm') : t('menu.clearAll')}
      </button>
    </motion.div>
  )
}
