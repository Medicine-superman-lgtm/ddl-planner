import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { playStart, playChime, toggleNoise, stopNoise, isNoiseOn } from '../lib/audio'
import { spring } from '../lib/motion'
import { SegmentedControl } from './SegmentedControl.jsx'

const DUR = { focus25: 25 * 60, focus15: 15 * 60, break5: 5 * 60 }
const MODES = ['focus25', 'focus15', 'break5']

function mmss(s) {
  const m = Math.floor(s / 60)
  const ss = s % 60
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}

export function PomodoroOverlay({ t, pomodoro, onClose, onCompleteFocus }) {
  const [mode, setMode] = useState(pomodoro.mode)
  const [remaining, setRemaining] = useState(DUR[pomodoro.mode])
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState('idle') // idle | running | paused | done
  const [noise, setNoise] = useState(isNoiseOn())
  const completedRef = useRef(false)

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
    if (remaining === 0 && running && !completedRef.current) {
      completedRef.current = true
      setRunning(false)
      setPhase('done')
      if (mode.startsWith('focus')) {
        const mins = mode === 'focus25' ? 25 : 15
        playChime('complete')
        onCompleteFocus(pomodoro.taskId, pomodoro.microtaskId, mins)
      } else {
        playChime('break')
      }
    }
  }, [remaining, running, mode, pomodoro, onCompleteFocus])

  useEffect(() => () => stopNoise(), [])

  const switchMode = (m) => {
    completedRef.current = false
    setMode(m)
    setRemaining(DUR[m])
    setRunning(false)
    setPhase('idle')
  }

  const toggleRun = () => {
    if (running) {
      setRunning(false)
      setPhase('paused')
      return
    }
    if (phase === 'done') {
      completedRef.current = false
      setRemaining(DUR[mode])
    }
    setPhase('running')
    setRunning(true)
    playStart()
  }

  const reset = () => {
    completedRef.current = false
    setRemaining(DUR[mode])
    setRunning(false)
    setPhase('idle')
  }

  const isBreak = mode === 'break5'
  const totalSec = DUR[mode]
  const pct = ((totalSec - remaining) / totalSec) * 100
  const R = 128
  const C = 2 * Math.PI * R
  const isDone = phase === 'done'

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-fog/95 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className="w-full max-w-sm"
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={spring}
      >
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-mut">
            {isBreak ? t('pomo.break5') : t('pomo.current')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-mut transition hover:bg-line/60 hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-1 text-[16px] font-semibold text-ink">{pomodoro.taskName}</div>
        <div className="text-[13px] text-mut">{pomodoro.microtaskLabel}</div>

        <SegmentedControl
          id="pomo-mode"
          value={mode}
          onChange={switchMode}
          className="mt-6"
          options={MODES.map((m) => ({ value: m, label: t('pomo.' + m) }))}
        />

        <div className="relative mx-auto mt-8 flex h-64 w-64 items-center justify-center">
          {/* 呼吸光晕：仅 transform / opacity */}
          <motion.div
            aria-hidden
            className={'absolute inset-3 rounded-full blur-2xl ' + (isBreak ? 'bg-mb/25' : 'bg-brand/20')}
            animate={
              running
                ? { scale: [1, 1.1, 1], opacity: [0.45, 0.95, 0.45] }
                : { scale: 1, opacity: 0.3 }
            }
            transition={
              running ? { duration: 4.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.5 }
            }
          />
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 280 280">
            <circle cx="140" cy="140" r={R} fill="none" stroke="#E8E8E2" strokeWidth="3" />
            <circle
              cx="140"
              cy="140"
              r={R}
              fill="none"
              stroke={isBreak ? '#5B6F9A' : '#2F6F62'}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C - (C * pct) / 100}
              className="transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>
          <div className="relative text-center">
            {isDone ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={spring}
                className="flex flex-col items-center gap-1"
              >
                <span className="text-2xl">✦</span>
                <span className="text-[15px] font-semibold text-ink">{t('pomo.doneTitle')}</span>
              </motion.div>
            ) : (
              <div className="text-[64px] font-extralight tabular-nums leading-none tracking-tight text-ink">
                {mmss(remaining)}
              </div>
            )}
            <div className="mx-auto mt-3 max-w-[220px] text-[13px] text-mut">
              {isDone
                ? mode.startsWith('focus')
                  ? t('pomo.doneDesc', { m: mode === 'focus25' ? 25 : 15 })
                  : t('pomo.breakDone')
                : t('pomo.' + mode)}
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink-soft transition hover:border-mut"
            title={t('pomo.reset')}
          >
            <RotateCcw size={18} />
          </button>
          <motion.button
            type="button"
            onClick={toggleRun}
            whileTap={{ scale: 0.93 }}
            transition={spring}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-[0_12px_28px_-10px_rgba(47,111,98,0.55)] transition-colors hover:bg-brand-deep"
          >
            {running ? <Pause size={26} /> : <Play size={26} fill="currentColor" className="ml-0.5" />}
          </motion.button>
          <button
            type="button"
            onClick={() => setNoise(toggleNoise())}
            className={
              'flex h-11 w-11 items-center justify-center rounded-full border transition ' +
              (noise
                ? 'border-mb bg-mb-soft text-mb-deep'
                : 'border-black/[0.08] bg-white text-ink-soft hover:border-mut')
            }
            title={t('pomo.noise')}
          >
            {noise ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>

        <div className="mt-5 text-center text-[12px] text-mut">{t('pomo.noise')} · Web Audio</div>
      </motion.div>
    </motion.div>
  )
}
