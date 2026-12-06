import { todayStr, daysBetween } from './dates'
import { createTaskFromSteps } from './decompose'

const AI_CONFIG_KEY = 'focusflow.ai.config.v5'
const AI_QUOTA_KEY = 'focusflow.ai.quota.v5'

export const DAILY_FREE_LIMIT = 5
const REQUEST_TIMEOUT_MS = 12000

const EMPTY_CFG = { baseUrl: '', apiKey: '', model: '' }

export function loadAiConfig() {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY)
    if (!raw) return { ...EMPTY_CFG }
    const p = JSON.parse(raw)
    return {
      baseUrl: typeof p?.baseUrl === 'string' ? p.baseUrl : '',
      apiKey: typeof p?.apiKey === 'string' ? p.apiKey : '',
      model: typeof p?.model === 'string' ? p.model : '',
    }
  } catch {
    return { ...EMPTY_CFG }
  }
}

export function saveAiConfig({ baseUrl = '', apiKey = '', model = '' }) {
  const next = { baseUrl: baseUrl.trim(), apiKey: apiKey.trim(), model: model.trim() }
  try {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function clearAiConfig() {
  try {
    localStorage.removeItem(AI_CONFIG_KEY)
  } catch {
    /* ignore */
  }
  return { ...EMPTY_CFG }
}

export function hasCustomKey(cfg) {
  return Boolean(cfg && typeof cfg.apiKey === 'string' && cfg.apiKey.trim().length > 0)
}

export function getFreeQuota() {
  const today = todayStr()
  try {
    const raw = localStorage.getItem(AI_QUOTA_KEY)
    const p = raw ? JSON.parse(raw) : null
    if (p && p.date === today) {
      const used = Math.max(0, Number(p.used) || 0)
      return { date: today, used, limit: DAILY_FREE_LIMIT, remaining: Math.max(0, DAILY_FREE_LIMIT - used) }
    }
  } catch {
    /* ignore */
  }
  return { date: today, used: 0, limit: DAILY_FREE_LIMIT, remaining: DAILY_FREE_LIMIT }
}

export function consumeFreeQuota() {
  const cur = getFreeQuota()
  const used = cur.used + 1
  try {
    localStorage.setItem(AI_QUOTA_KEY, JSON.stringify({ date: cur.date, used }))
  } catch {
    /* ignore */
  }
  return { date: cur.date, used, limit: DAILY_FREE_LIMIT, remaining: Math.max(0, DAILY_FREE_LIMIT - used) }
}

/**
 * AI 智能拆解（v4）：失败时不再降级到旧规则引擎，
 * 而是返回 { ok:false, reason }，由界面内联提示用户去设置 Key 或切换手动拆解。
 * reason: quota_exhausted | no_config | timeout | unavailable
 */
export async function decomposeWithAi({
  name,
  type,
  deadline,
  importance = 'medium',
  strategy = 'balanced',
  dailyMinutes = 120,
  lang = 'cn',
  description = '',
  extractedFileText = '',
  images = [],
  attachmentNames = [],
}) {
  const cfg = loadAiConfig()
  const usingByok = hasCustomKey(cfg)
  const quota = getFreeQuota()

  if (!usingByok && quota.remaining <= 0) {
    return { ok: false, reason: 'quota_exhausted', quota }
  }

  const today = todayStr()
  const daysLeft = Math.max(1, daysBetween(today, deadline) + 1)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const headers = { 'Content-Type': 'application/json' }
    const payload = { name, type, deadline, importance, daysLeft, dailyMinutes, lang }
    if (description && description.trim()) payload.description = description.trim()
    if (extractedFileText && extractedFileText.trim()) {
      payload.extractedFileText = extractedFileText.trim()
    }
    if (Array.isArray(images) && images.length > 0) {
      payload.images = images.slice(0, 2)
    }
    if (usingByok) {
      payload.customApiKey = cfg.apiKey
      if (cfg.baseUrl) payload.customBaseUrl = cfg.baseUrl
      if (cfg.model) payload.customModel = cfg.model
      headers['X-AI-Api-Key'] = cfg.apiKey
      if (cfg.baseUrl) headers['X-AI-Base-Url'] = cfg.baseUrl
      if (cfg.model) headers['X-AI-Model'] = cfg.model
    }

    const res = await fetch('/api/decompose', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!res.ok) {
      let reason = 'unavailable'
      if (res.status === 503) reason = 'no_config'
      else if (res.status === 504) reason = 'timeout'
      return { ok: false, reason, quota: getFreeQuota() }
    }

    const data = await res.json()
    if (!data || data.fallback || !Array.isArray(data.steps) || data.steps.length < 2) {
      return { ok: false, reason: 'unavailable', quota: getFreeQuota() }
    }

    const updatedQuota = usingByok ? quota : consumeFreeQuota()
    const aiSource = usingByok ? 'ai_byok' : 'ai_builtin'
    // 隐私与配额保护：绝不把 Base64 图片或全文 PDF 存进 localStorage，仅存简短摘要和文件名
    const task = createTaskFromSteps({
      name,
      type,
      deadline,
      importance,
      strategy,
      steps: data.steps,
      aiSource,
      aiModel: data.model || '',
      descriptionSummary: description ? description.trim().slice(0, 120) : '',
      attachmentNames,
    })
    return {
      ok: true,
      task,
      engine: aiSource,
      model: data.model || '',
      visionFallback: Boolean(data.visionFallback),
      quota: updatedQuota,
    }
  } catch (err) {
    clearTimeout(timer)
    return {
      ok: false,
      reason: err?.name === 'AbortError' ? 'timeout' : 'unavailable',
      quota: getFreeQuota(),
    }
  }
}
