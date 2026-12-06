import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { OFFICIAL_SIGNATURE } from '../lib/i18n'
import { spring, ease } from '../lib/motion'

export function AboutModal({ t, onClose }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 p-0 backdrop-blur-md sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      onClick={onClose}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={spring}
        className="sheet-shadow w-full max-w-md rounded-t-[28px] bg-white p-6 sm:rounded-[28px] sm:p-7"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2-7.2-2.3 7.2-2.3z" />
              </svg>
            </span>
            <h2 className="text-[18px] font-semibold tracking-tight text-ink">
              {t('about.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-fog hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-4 text-[14px] leading-relaxed text-ink-soft">{t('about.desc')}</p>

        {/* 比赛官方中英双语统一署名（逐字一致） */}
        <div className="mt-5 rounded-2xl border border-line bg-fog/80 px-4 py-4 text-[12.5px] leading-relaxed text-ink-soft">
          <div className="font-semibold text-ink">{OFFICIAL_SIGNATURE.zhTitle}</div>
          <div>{OFFICIAL_SIGNATURE.zhOrg}</div>
          <div className="mt-2.5 font-semibold text-ink">{OFFICIAL_SIGNATURE.enTitle}</div>
          <div>{OFFICIAL_SIGNATURE.enLine1}</div>
          <div>{OFFICIAL_SIGNATURE.enLine2}</div>
          <div>{OFFICIAL_SIGNATURE.enLine3}</div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-full bg-brand py-2.5 text-[14px] font-semibold text-white transition hover:bg-brand-deep"
        >
          {t('about.close')}
        </button>
      </motion.div>
    </motion.div>
  )
}
