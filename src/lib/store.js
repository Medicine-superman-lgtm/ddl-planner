const TASKS_KEY = 'focusflow.tasks.v5'
const SETTINGS_KEY = 'focusflow.settings.v5'

export const defaultSettings = {
  lang: 'cn',
  energy: 'full', // idle | tired | full
  dailyMinutes: 90, // 默认 1.5h（90 分钟）
  strategy: 'balanced', // balanced | priority_front | ramp_up
  sortBy: 'deadline', // deadline | priority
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
