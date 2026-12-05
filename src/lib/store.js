const TASKS_KEY = 'focusflow.tasks.v4'
const SETTINGS_KEY = 'focusflow.settings.v4'

export const defaultSettings = {
  lang: 'cn',
  energy: 'full', // full | tired | idle
  dailyMinutes: 120, // 全局「每日可用学习时长」，单位为分钟
  strategy: 'balanced', // balanced | priority_front | ramp_up
  sortBy: 'priority', // priority | deadline
  initialized: false,
}

export function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function saveTasks(tasks) {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
  } catch {
    /* ignore quota errors */
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return { ...defaultSettings, ...parsed }
  } catch {
    return { ...defaultSettings }
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* ignore */
  }
}
