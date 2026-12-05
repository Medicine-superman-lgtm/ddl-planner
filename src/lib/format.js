export function round5(x) {
  return Math.max(5, Math.round(x / 5) * 5)
}

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x))
}

let counter = 0
export function uid() {
  counter += 1
  return (
    Date.now().toString(36) +
    counter.toString(36) +
    Math.random().toString(36).slice(2, 7)
  )
}

export function fmtMinutes(m, lang) {
  const total = Math.round(m || 0)
  const h = Math.floor(total / 60)
  const mm = total % 60
  if (lang === 'en') {
    if (h && mm) return `${h}h ${mm}m`
    if (h) return `${h}h`
    return `${mm}m`
  }
  if (h && mm) return `${h}小时${mm}分钟`
  if (h) return `${h}小时`
  return `${mm}分钟`
}

export function fmtHours(h, lang) {
  if (!h || h <= 0) return lang === 'en' ? '~0m' : '约0分钟'
  if (h < 0.25) return lang === 'en' ? '~15m' : '约15分钟'
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  if (lang === 'en') {
    if (hh && mm) return `~${hh}h ${mm}m`
    if (hh) return `~${hh}h`
    return `~${mm}m`
  }
  if (hh && mm) return `约${hh}小时${mm}分钟`
  if (hh) return `约${hh}小时`
  return `约${mm}分钟`
}