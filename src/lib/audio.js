// 纯 Web Audio API 合成：轻柔白噪音 + 完成提示音，无任何外部音频文件
let ctx = null
let noiseSource = null
let noiseGain = null
let noiseFilter = null

function getCtx() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx
}

function makeNoiseBuffer(c) {
  const size = 2 * c.sampleRate
  const buf = c.createBuffer(1, size, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1
  return buf
}

export function isNoiseOn() {
  return !!noiseSource
}

export function startNoise() {
  const c = getCtx()
  if (!c || noiseSource) return false
  noiseSource = c.createBufferSource()
  noiseSource.buffer = makeNoiseBuffer(c)
  noiseSource.loop = true
  noiseFilter = c.createBiquadFilter()
  noiseFilter.type = 'lowpass'
  noiseFilter.frequency.value = 850
  noiseGain = c.createGain()
  noiseGain.gain.value = 0.0001
  noiseSource.connect(noiseFilter)
  noiseFilter.connect(noiseGain)
  noiseGain.connect(c.destination)
  noiseSource.start()
  noiseGain.gain.linearRampToValueAtTime(0.05, c.currentTime + 1.2)
  return true
}

export function stopNoise() {
  if (!noiseSource || !ctx) return
  const c = ctx
  const g = noiseGain
  const s = noiseSource
  try {
    g.gain.cancelScheduledValues(c.currentTime)
    g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.4)
  } catch {
    /* ignore */
  }
  setTimeout(() => {
    try {
      s.stop()
    } catch {
      /* ignore */
    }
  }, 450)
  noiseSource = null
  noiseGain = null
  noiseFilter = null
}

export function toggleNoise() {
  if (isNoiseOn()) {
    stopNoise()
    return false
  }
  return startNoise()
}

export function playStart() {
  const c = getCtx()
  if (!c) return
  const t = c.currentTime
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'triangle'
  o.frequency.setValueAtTime(520, t)
  o.frequency.exponentialRampToValueAtTime(780, t + 0.08)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.09, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
  o.connect(g)
  g.connect(c.destination)
  o.start(t)
  o.stop(t + 0.4)
}

export function playChime(kind = 'complete') {
  const c = getCtx()
  if (!c) return
  const t = c.currentTime
  const freqs = kind === 'break' ? [392, 523.25] : [523.25, 659.25, 783.99]
  freqs.forEach((f, i) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.value = f
    const start = t + i * 0.18
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(0.12, start + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.7)
    o.connect(g)
    g.connect(c.destination)
    o.start(start)
    o.stop(start + 0.75)
  })
}