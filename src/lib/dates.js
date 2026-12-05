function pad(n) {
  return String(n).padStart(2, '0')
}

export function toYMD(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayStr() {
  return toYMD(new Date())
}

export function parseYMD(s) {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s, n) {
  const d = parseYMD(s)
  d.setDate(d.getDate() + n)
  return toYMD(d)
}

// to - from 的日历日差（整数，去掉时分秒）
export function daysBetween(from, to) {
  const a = parseYMD(from)
  const b = parseYMD(to)
  return Math.round((b - a) / 86400000)
}

const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六']
const WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function fmtDate(s, lang) {
  const d = parseYMD(s)
  if (lang === 'en') return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}`
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function fmtDateFull(s, lang) {
  const d = parseYMD(s)
  if (lang === 'en') {
    return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${WEEK_EN[d.getDay()]}`
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · 周${WEEK_CN[d.getDay()]}`
}

// 相对日描述：今天 / 明天 / 3 天后 / 逾期 2 天 …
export function relativeDay(s, lang) {
  const diff = daysBetween(todayStr(), s)
  if (diff === 0) return lang === 'en' ? 'Today' : '今天'
  if (diff === 1) return lang === 'en' ? 'Tomorrow' : '明天'
  if (diff === -1) return lang === 'en' ? 'Yesterday' : '昨天'
  if (diff > 1 && diff <= 7) return lang === 'en' ? `In ${diff} days` : `${diff} 天后`
  if (diff < -1) return lang === 'en' ? `${-diff} days overdue` : `逾期 ${-diff} 天`
  return fmtDate(s, lang)
}