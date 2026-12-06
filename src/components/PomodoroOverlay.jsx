import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { playChime } from '../lib/audio'
import { spring } from '../lib/motion'

function mmss(sec) {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

// 极简无干扰番茄钟视图（严格落实 User A 反馈：无白噪音按钮、无时长切换器、无设置项）
// 画面居中仅保留 3 个核心元素：1) 微任务标题  2) 细线深绿进度环 + 等宽大倒计时（点击暂停/继续）  3) 重置 / 完成 胶囊按钮
export function PomodoroOverlay({ t, pomodoro, onClose, onCompleteTask }) {
  const totalSec = Math.max(60, (pomodoro.minutes || 15) * 60)
  const [remaining, setRemaining] = useState(totalSec)
  const [running, setRunning] = useState(true)
  const doneRef = useRef(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(id)
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    if (remaining === 0 && !doneRef.current) {
      doneRef.current = true
      setRunning(false)
      playChime('complete')
      onCompleteTask(pomodoro.taskId, pomodoro.microtaskId)
    }
  }, [remaining, pomodoro, onCompleteTask])

  const handleReset = () => {
    doneRef.current = false
    setRemaining(totalSec)
    setRunning(true)
  }

  const handleFinishNow = () => {
    doneRef.current = true
    setRunning(false)
    playChime('complete')
    onCompleteTask(pomodoro.taskId, pomodoro.microtaskId)
  }

  const progress = ((totalSec - remaining) / totalSec) * 100
  const R = 136
  const C = 2 * Math.PI * R

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F6F7F4] px-6"
    >
      {/* 右上角极隐蔽返回箭头（亦支持按 ESC 退出） */}
      <button
        type="button"
        onClick={onClose}
        aria-label={t('pomo.back')}
        title={`${t('pomo.back')} (Esc)`}
        className="fixed right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full text-mut/55 transition hover:bg-black/[0.04] hover:text-ink-soft"
      >
        <ArrowLeft size={18} />
      </button>

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={spring}
        className="flex w-full max-w-md flex-col items-center text-center"
      >
        {/* 1. 上方：当前微任务标题 */}
        <h1 className="max-w-sm text-[19px] font-medium leading-snug tracking-tight text-ink sm:text-[21px]">
          {pomodoro.microtaskLabel}
        </h1>

        {/* 2. 中央：极简细线条深绿圆形进度环 + 超大号等宽倒计时（点击圆环轻触暂停/继续） */}
        <button
          type="button"
          onClick={() => setRunning((v) => !v)}
          className="group relative my-10 flex h-72 w-72 cursor-pointer items-center justify-center rounded-full focus:outline-none"
        >
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 300 300">
            <circle
              cx="150"
              cy="150"
              r={R}
              fill="none"
              stroke="rgba(46, 107, 82, 0.11)"
              strokeWidth="2.5"
            />
            <circle
              cx="150"
              cy="150"
              r={R}
              fill="none"
              stroke="#2E6B52"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C - (C * progress) / 100}
              className="transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>

          <div className="relative flex flex-col items-center">
            <span className="text-[66px] font-extralight tabular-nums leading-none tracking-tight text-ink sm:text-[72px]">
              {mmss(remaining)}
            </span>
            {!running && (
              <span className="mt-3 text-[12.5px] text-mut">{t('pomo.paused')}</span>
            )}
          </div>
        </button>

        {/* 3. 下方：仅留两个圆润胶囊按钮 —— 重置（白底）和 完成（浅绿底） */}
        <div className="flex items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={handleReset}
            className="min-w-[104px] rounded-full border border-black/[0.07] bg-white px-6 py-2.5 text-[14.5px] font-medium text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-paper hover:text-ink"
          >
            {t('pomo.reset')}
          </button>

          <button
            type="button"
            onClick={handleFinishNow}
            className="min-w-[104px] rounded-full bg-brand-soft px-6 py-2.5 text-[14.5px] font-semibold text-brand transition hover:bg-brand hover:text-white"
          >
            {t('pomo.complete')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
