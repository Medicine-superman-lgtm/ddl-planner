import { motion } from 'framer-motion'
import { spring } from '../lib/motion'

// 苹果风格分段控件：背景胶囊通过 layoutId 以物理弹簧滑动跟随
export function SegmentedControl({ id, options, value, onChange, className = '', ariaLabel }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={'relative flex rounded-full bg-line/70 p-1 ' + className}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={
              'relative flex-1 rounded-full px-4 py-2 text-[14px] font-medium transition-colors ' +
              (active ? 'text-ink' : 'text-mut hover:text-ink-soft')
            }
          >
            {active && (
              <motion.span
                layoutId={id + '-pill'}
                transition={spring}
                className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.09)]"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
