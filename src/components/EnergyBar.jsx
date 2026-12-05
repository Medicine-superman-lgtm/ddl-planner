import { motion } from 'framer-motion'
import { Zap, BatteryMedium, Coffee } from 'lucide-react'
import { spring } from '../lib/motion'

const OPTIONS = [
  { id: 'full', icon: Zap },
  { id: 'tired', icon: BatteryMedium },
  { id: 'idle', icon: Coffee },
]

export function EnergyBar({ t, value, onChange }) {
  return (
    <section className="mb-6">
      <div className="mb-2.5 text-[13px] font-medium text-mut">{t('energy.title')}</div>
      <div className="grid grid-cols-3 gap-2.5 rounded-[22px] bg-line/60 p-1.5 sm:gap-3">
        {OPTIONS.map((o) => {
          const Icon = o.icon
          const active = value === o.id
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              className="relative flex flex-col items-start gap-1 rounded-2xl px-3 py-3 text-left sm:px-4 sm:py-3.5"
            >
              {active && (
                <motion.span
                  layoutId="energy-pill"
                  transition={spring}
                  className="absolute inset-0 rounded-2xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_20px_-12px_rgba(0,0,0,0.12)]"
                />
              )}
              <span
                className={
                  'relative z-10 flex items-center gap-2 text-[15px] font-semibold transition-colors ' +
                  (active ? 'text-brand-deep' : 'text-ink-soft')
                }
              >
                <Icon size={16} className={active ? 'text-brand' : 'text-mut'} />
                {t('energy.' + o.id)}
              </span>
              <span className="relative z-10 text-[12px] leading-snug text-mut sm:text-[13px]">
                {t('energy.' + o.id + '.hint')}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
