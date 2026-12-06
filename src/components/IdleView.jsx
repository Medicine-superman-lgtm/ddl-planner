import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { getMicrotaskLabel } from '../lib/decompose'
import { ConfettiBurst } from './ConfettiBurst.jsx'
import { spring } from '../lib/motion'

export function IdleView({
  t,
  lang,
  queue,
  onStart15,
  onCompleteItem,
}) {
  const [skipOffset, setSkipOffset] = useState(0)
  const [confettiKey, setConfettiKey] = useState(0)

  if (!queue || queue.length === 0) {
    return (
      <div className="mx-auto w-full max-w-xl">
        <div className="notes-card relative overflow-hidden rounded-[32px] px-8 py-16 text-center sm:px-12">
          <ConfettiBurst triggerKey={confettiKey} />
          <div className="text-[28px]">✨</div>
          <h2 className="mt-3 text-[21px] font-semibold tracking-tight text-ink">
            {t('idle.allDoneTitle')}
          </h2>
          <p className="mt-2 text-[14.5px] text-mut">{t('idle.allDoneSub')}</p>
        </div>
      </div>
    )
  }

  const idx = skipOffset % queue.length
  const { task, mt } = queue[idx]
  const label = getMicrotaskLabel(mt, lang, t)

  const handleSwap = () => {
    setSkipOffset((n) => n + 1)
  }

  const handleDone = () => {
    setConfettiKey((k) => k + 1)
    onCompleteItem(task.id, mt.id)
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="notes-card relative overflow-hidden rounded-[32px] px-7 py-12 text-center sm:px-14 sm:py-16">
        <ConfettiBurst triggerKey={confettiKey} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mt.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* 顶部小号灰字：所属项目名 */}
            <div className="text-[13.5px] font-medium text-mut">{task.name}</div>

            {/* 居中大号黑字：当前推荐的 1 个微任务 */}
            <h1 className="mx-auto mt-3.5 max-w-md text-[22px] font-semibold leading-snug tracking-tight text-ink sm:text-[26px]">
              {label}
            </h1>

            {/* 正中浅绿主胶囊按钮：▶ 先做 15 分钟（带深绿圆形播放图标） */}
            <div className="mt-9">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={spring}
                onClick={() => onStart15(task, mt)}
                className="inline-flex items-center gap-3 rounded-full bg-brand-soft py-2.5 pl-2.5 pr-6 text-[15.5px] font-semibold text-brand transition hover:bg-[#d8e9df]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white shadow-sm">
                  <Play size={14} fill="currentColor" className="ml-0.5" />
                </span>
                <span>{t('idle.start15')}</span>
              </motion.button>
            </div>

            {/* 下方两枚轻量操作：↶ 换一件 和 ✓ 做完了 */}
            <div className="mt-7 flex items-center justify-center gap-6 text-[13.5px] font-medium text-ink-soft">
              {queue.length > 1 && (
                <button
                  type="button"
                  onClick={handleSwap}
                  className="rounded-full px-3.5 py-1.5 transition hover:bg-fog hover:text-ink"
                >
                  ↶ {t('idle.swap')}
                </button>
              )}
              <button
                type="button"
                onClick={handleDone}
                className="rounded-full px-3.5 py-1.5 transition hover:bg-brand-soft/70 hover:text-brand"
              >
                ✓ {t('idle.done')}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
