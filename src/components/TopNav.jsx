import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, MoreHorizontal } from 'lucide-react'
import { LoadPopover } from './LoadPopover.jsx'
import { MoreMenu } from './MoreMenu.jsx'
import { spring } from '../lib/motion'

const GEARS = [
  { id: 'idle', emoji: '🌱' },
  { id: 'tired', emoji: '🫧' },
  { id: 'full', emoji: '🌲' },
]

export function TopNav({
  t,
  energy,
  onEnergyChange,
  stats,
  dailyMinutes,
  strategy,
  onDailyChange,
  onStrategyChange,
  onDeferExcess,
  onNewTask,
  hasByok,
  quota,
  onOpenAiSettings,
  onToggleLang,
  onOpenAbout,
  onRestoreSample,
  onClearAll,
}) {
  const [openPopover, setOpenPopover] = useState(null) // 'load' | 'more' | null
  const navRef = useRef(null)

  const cap = Math.max(30, dailyMinutes)
  const hours = Math.round((cap / 60) * 10) / 10
  const excess = Math.max(0, stats.planned - cap)
  const overloaded = excess > 0

  useEffect(() => {
    if (!openPopover) return undefined
    const onDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenPopover(null)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenPopover(null)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [openPopover])

  return (
    <header className="sticky top-0 z-30 px-3 pt-3.5 sm:px-6 sm:pt-5">
      <div
        ref={navRef}
        className="float-pill-bar mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 rounded-[28px] px-3.5 py-2 backdrop-blur-md sm:flex-nowrap sm:rounded-full sm:px-5 sm:py-2.5"
      >
        {/* 左侧：四角星图标 + FocusFlow */}
        <div className="flex items-center gap-2 pl-1">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
              <path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2-7.2-2.3 7.2-2.3z" />
            </svg>
          </span>
          <span className="text-[15.5px] font-semibold tracking-tight text-ink">
            {t('app.name')}
          </span>
        </div>

        {/* 中间：三档精力滑动分段胶囊 🌱 摆烂 | 🫧 微累 | 🌲 满血 */}
        <div
          role="tablist"
          className="order-3 flex w-full items-center justify-center rounded-full bg-[#ECEFEA] p-1 sm:order-2 sm:w-auto"
        >
          {GEARS.map((g) => {
            const active = energy === g.id
            return (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onEnergyChange(g.id)}
                className={
                  'relative flex-1 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors sm:flex-initial sm:px-4 ' +
                  (active ? 'text-ink font-semibold' : 'text-ink-soft hover:text-ink')
                }
              >
                {active && (
                  <motion.span
                    layoutId="top-energy-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(20,28,22,0.09)]"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap">
                  <span>{g.emoji}</span>
                  <span>{t('energy.' + g.id)}</span>
                </span>
              </button>
            )
          })}
        </div>

        {/* 右侧：今日负荷胶囊 + 新建按钮 + 更多菜单按钮 */}
        <div className="order-2 flex items-center gap-1.5 sm:order-3 sm:gap-2">
          {/* 今日负荷胶囊 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenPopover((p) => (p === 'load' ? null : 'load'))}
              className={
                'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium tabular-nums transition ' +
                (overloaded
                  ? 'border-warn/25 bg-warn-soft text-warn font-semibold hover:bg-[#faecd2]'
                  : 'border-black/[0.07] bg-fog/80 text-ink-soft hover:bg-line/70 hover:text-ink')
              }
            >
              <span
                className={
                  'inline-block h-2.5 w-2.5 rounded-full border-[1.75px] ' +
                  (overloaded ? 'border-warn' : 'border-brand')
                }
              />
              <span>
                {overloaded
                  ? t('nav.over', { m: excess })
                  : `${stats.planned}m / ${hours}h`}
              </span>
            </button>

            <AnimatePresence>
              {openPopover === 'load' && (
                <LoadPopover
                  t={t}
                  stats={stats}
                  dailyMinutes={dailyMinutes}
                  strategy={strategy}
                  onDailyChange={onDailyChange}
                  onStrategyChange={onStrategyChange}
                  onDeferExcess={() => {
                    onDeferExcess()
                    setOpenPopover(null)
                  }}
                />
              )}
            </AnimatePresence>
          </div>

          {/* + 新建 白色圆角胶囊 */}
          <button
            type="button"
            onClick={onNewTask}
            className="flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink transition hover:border-brand/35 hover:bg-fog"
          >
            <Plus size={14} strokeWidth={2.2} />
            <span>{t('nav.new')}</span>
          </button>

          {/* 圆形 ··· 更多菜单按钮 */}
          <div className="relative">
            <button
              type="button"
              aria-label={t('nav.more')}
              onClick={() => setOpenPopover((p) => (p === 'more' ? null : 'more'))}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink-soft transition hover:bg-fog hover:text-ink"
            >
              <MoreHorizontal size={16} />
            </button>

            <AnimatePresence>
              {openPopover === 'more' && (
                <MoreMenu
                  t={t}
                  hasByok={hasByok}
                  quota={quota}
                  onOpenAiSettings={onOpenAiSettings}
                  onToggleLang={onToggleLang}
                  onOpenAbout={onOpenAbout}
                  onRestoreSample={onRestoreSample}
                  onClearAll={onClearAll}
                  onClose={() => setOpenPopover(null)}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  )
}
