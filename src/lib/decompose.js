import { todayStr, addDays, daysBetween } from './dates'
import { uid, round5, clamp } from './format'

export const TYPES = ['paper', 'exam', 'speech', 'custom']
export const STRATEGIES = ['balanced', 'priority_front', 'ramp_up']
export const IMPORTANCES = ['high', 'medium', 'low']

export function getMicrotaskLabel(mt, lang, t) {
  if (lang === 'en' && mt.titleEn) return mt.titleEn
  if (lang !== 'en' && mt.titleCn) return mt.titleCn
  return mt.titleCn || mt.titleEn || (t ? t(mt.stage) : mt.stage)
}

// 按阶段自动重算每个微任务在所属阶段内的序号 stageIndex / stageCount
export function normalizeStageIndices(microtasks) {
  const counts = new Map()
  for (const m of microtasks) {
    const key = m.stage || '执行步骤'
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  const seen = new Map()
  return microtasks.map((m) => {
    const key = m.stage || '执行步骤'
    const idx = (seen.get(key) || 0) + 1
    seen.set(key, idx)
    const nominal = round5(clamp(Number(m.nominal) || Number(m.buffered) || 15, 10, 60))
    const buffered = round5(clamp(Number(m.buffered) || nominal, 10, 60))
    return {
      ...m,
      stage: key,
      stageIndex: idx,
      stageCount: counts.get(key) || 1,
      nominal,
      buffered,
    }
  })
}

// ---------- 排期曲线 ----------
function buildDayWeights(totalDays, strategy, importance) {
  if (totalDays <= 1) return [1]
  const weights = []
  for (let d = 0; d < totalDays; d++) {
    const ratio = d / (totalDays - 1)
    if (strategy === 'priority_front') {
      if (importance === 'high' || totalDays <= 4) weights.push(1.65 - 0.95 * ratio)
      else if (importance === 'low') weights.push(0.75 + 0.55 * ratio)
      else weights.push(1.25 - 0.45 * ratio)
    } else if (strategy === 'ramp_up') {
      weights.push(0.6 + 0.7 * Math.sin(ratio * Math.PI))
    } else {
      weights.push(1)
    }
  }
  const sum = weights.reduce((a, b) => a + b, 0)
  return weights.map((w) => w / sum)
}

export function scheduleMicrotasks(
  microtasks,
  deadline,
  { strategy = 'balanced', startDate = todayStr(), importance = 'medium' } = {},
) {
  const totalDays = Math.max(1, daysBetween(startDate, deadline) + 1)
  const pendingIndices = []
  let totalPendingMin = 0
  microtasks.forEach((m, idx) => {
    if (!m.completed) {
      pendingIndices.push(idx)
      totalPendingMin += m.buffered
    }
  })
  if (pendingIndices.length === 0) return microtasks.map((m) => ({ ...m }))

  const weights = buildDayWeights(totalDays, strategy, importance)
  const cumTargets = []
  let acc = 0
  for (const w of weights) {
    acc += w
    cumTargets.push(acc)
  }

  const next = microtasks.map((m) => ({ ...m }))
  let assignedMin = 0
  for (const idx of pendingIndices) {
    const m = next[idx]
    const midpoint = (assignedMin + m.buffered * 0.5) / Math.max(1, totalPendingMin)
    let dayIdx = cumTargets.findIndex((c) => midpoint <= c + 1e-9)
    if (dayIdx < 0) dayIdx = totalDays - 1
    m.dueDate = addDays(startDate, dayIdx)
    assignedMin += m.buffered
  }
  return next
}

// ---------- 创建任务 ----------
// A) AI 或预置步骤创建任务（统一采用直接清晰分钟数，不额外虚增缓冲，所见即所得）
export function createTaskFromSteps({
  id,
  name,
  type,
  deadline,
  importance = 'high',
  strategy = 'balanced',
  steps,
  aiSource = 'ai_builtin',
  aiModel = '',
  descriptionSummary = '',
  attachmentNames = [],
  preserveDates = false,
}) {
  const raw = normalizeStageIndices(
    steps.map((s) => {
      const mins = round5(clamp(Number(s.nominal) || 15, 10, 45))
      return {
        id: s.id || uid(),
        stage: s.stageLabel || s.stage || '核心推进',
        titleCn: s.titleCn,
        titleEn: s.titleEn || s.titleCn,
        nominal: mins,
        buffered: mins,
        dueDate: s.dueDate || null,
        completed: Boolean(s.completed),
        elapsed: s.completed ? mins : Number(s.elapsed) || 0,
      }
    }),
  )

  const summary =
    typeof descriptionSummary === 'string' && descriptionSummary.trim()
      ? descriptionSummary.trim().slice(0, 120)
      : ''
  const files = Array.isArray(attachmentNames)
    ? attachmentNames.filter((n) => typeof n === 'string' && n.trim()).slice(0, 2)
    : []

  return {
    id: id || uid(),
    name,
    type,
    deadline,
    importance,
    aiSource,
    aiModel,
    ...(summary ? { descriptionSummary: summary } : {}),
    ...(files.length ? { attachmentNames: files } : {}),
    createdAt: new Date().toISOString(),
    microtasks: preserveDates
      ? raw
      : scheduleMicrotasks(raw, deadline, {
          strategy,
          startDate: todayStr(),
          importance,
        }),
  }
}

// B) v5 手动极简拆解：每行一步 -> 自动按截止日期与每日负荷均匀分配步骤与建议时长
export function createSimpleManualTask({
  id,
  name,
  type,
  deadline,
  importance = 'medium',
  strategy = 'balanced',
  stepsText = '',
  dailyMinutes = 90,
}) {
  const lines = String(stepsText || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)

  const days = Math.max(1, daysBetween(todayStr(), deadline) + 1)
  const targetBudget = Math.min(days * Math.max(30, dailyMinutes), lines.length * 25)
  const perStep = round5(clamp(targetBudget / Math.max(1, lines.length), 15, 30))

  // 若用户在行内写了「阶段：内容」，自动提取阶段名；否则归入清晰的默认阶段
  const steps = lines.map((line) => {
    const colonMatch = line.match(/^([^：:]{2,8})[：:]\s*(.+)$/)
    if (colonMatch && !/^第[一二三四五六七八九十\d]+步$/.test(colonMatch[1])) {
      return {
        stageLabel: colonMatch[1].trim(),
        titleCn: colonMatch[2].trim(),
        titleEn: colonMatch[2].trim(),
        nominal: perStep,
      }
    }
    return {
      stageLabel: '拆解步骤',
      titleCn: line,
      titleEn: line,
      nominal: perStep,
    }
  })

  return createTaskFromSteps({
    id,
    name,
    type,
    deadline,
    importance,
    strategy,
    steps,
    aiSource: 'manual',
  })
}

// ---------- 阶段统计（用于满血模式「阶段进度」条与阶段筛选胶囊） ----------
export function getTaskStages(task, lang = 'cn', t = null) {
  const map = new Map()
  for (const m of task.microtasks) {
    const rawKey = m.stage || '核心推进'
    const label = t && rawKey.startsWith('stage.') ? t(rawKey) : rawKey
    if (!map.has(rawKey)) {
      map.set(rawKey, {
        key: rawKey,
        label,
        total: 0,
        done: 0,
        minutes: 0,
        doneMinutes: 0,
      })
    }
    const g = map.get(rawKey)
    g.total += 1
    g.minutes += m.buffered
    if (m.completed) {
      g.done += 1
      g.doneMinutes += m.buffered
    }
  }
  return [...map.values()]
}

// ---------- 动态重排与超负荷顺延 ----------
export function rescheduleAllWithStrategy(tasks, strategy) {
  const today = todayStr()
  return tasks.map((t) => ({
    ...t,
    microtasks: scheduleMicrotasks(t.microtasks, t.deadline, {
      strategy,
      startDate: today,
      importance: t.importance || 'medium',
    }),
  }))
}

export function autoRebalanceOverdue(tasks, strategy = 'balanced') {
  const today = todayStr()
  let movedCount = 0
  const nextTasks = tasks.map((task) => {
    const overduePending = task.microtasks.filter(
      (m) => !m.completed && m.dueDate && m.dueDate < today,
    )
    if (overduePending.length === 0 || task.deadline < today) return task
    movedCount += overduePending.length
    return {
      ...task,
      microtasks: scheduleMicrotasks(task.microtasks, task.deadline, {
        strategy,
        startDate: today,
        importance: task.importance || 'medium',
      }),
    }
  })
  return { tasks: nextTasks, movedCount }
}

export function deferTodayToFuture(task, strategy = 'balanced') {
  const today = todayStr()
  const tomorrow = addDays(today, 1)
  const unfinishedToday = task.microtasks.filter(
    (m) => !m.completed && m.dueDate && m.dueDate <= today,
  )
  if (unfinishedToday.length === 0) return { task, deferredCount: 0, reason: 'none' }

  const effectiveEnd = task.deadline > today ? task.deadline : tomorrow
  const daysLeft = Math.max(1, daysBetween(tomorrow, effectiveEnd) + 1)
  return {
    task: {
      ...task,
      microtasks: scheduleMicrotasks(task.microtasks, effectiveEnd, {
        strategy,
        startDate: tomorrow,
        importance: task.importance || 'medium',
      }),
    },
    deferredCount: unfinishedToday.length,
    daysLeft,
    reason: 'ok',
  }
}

// 温和顺延超出项（Xm）至明天：仅把超出每日上限的部分未完成微任务顺延到明天，保留今日核心节奏
export function deferExcessToday(tasks, dailyMinutes, strategy = 'balanced') {
  const today = todayStr()
  const tomorrow = addDays(today, 1)
  const stats = todayStats(tasks)
  const excess = stats.planned - dailyMinutes
  if (excess <= 0) return { tasks, movedMinutes: 0, movedCount: 0 }

  // 收集今日所有未完成微任务，按「低优先级优先顺延、截止日更远优先顺延」排序
  const candidates = []
  tasks.forEach((task, tIdx) => {
    const pri = computePriority(task)
    task.microtasks.forEach((m, mIdx) => {
      if (!m.completed && m.dueDate && m.dueDate <= today) {
        candidates.push({
          tIdx,
          mIdx,
          taskId: task.id,
          mtId: m.id,
          minutes: m.buffered,
          priScore: pri.score,
          deadline: task.deadline,
        })
      }
    })
  })

  if (candidates.length === 0) return { tasks, movedMinutes: 0, movedCount: 0 }

  candidates.sort((a, b) => {
    if (a.priScore !== b.priScore) return a.priScore - b.priScore
    if (a.deadline !== b.deadline) return b.deadline.localeCompare(a.deadline)
    return a.minutes - b.minutes
  })

  const toDeferIds = new Set()
  let reduced = 0
  for (const c of candidates) {
    if (reduced >= excess) break
    toDeferIds.add(c.mtId)
    reduced += c.minutes
  }

  const nextTasks = tasks.map((task) => {
    const hasDeferred = task.microtasks.some((m) => toDeferIds.has(m.id))
    if (!hasDeferred) return task
    const updatedMts = task.microtasks.map((m) =>
      toDeferIds.has(m.id) ? { ...m, dueDate: tomorrow } : m,
    )
    return { ...task, microtasks: updatedMts }
  })

  return { tasks: nextTasks, movedMinutes: reduced, movedCount: toDeferIds.size }
}

// ---------- 统计 / 优先级 / 动态推荐队列 ----------
export function getTaskProgress(task) {
  const totalCount = task.microtasks.length
  const doneCount = task.microtasks.filter((m) => m.completed).length
  const totalMin = task.microtasks.reduce((s, m) => s + m.buffered, 0)
  const doneMin = task.microtasks.reduce(
    (s, m) => s + (m.completed ? m.buffered : Math.min(m.elapsed || 0, m.buffered)),
    0,
  )
  const remainMin = Math.max(0, totalMin - doneMin)
  const pct = totalMin > 0 ? Math.round((doneMin / totalMin) * 100) : 0
  return {
    totalCount,
    doneCount,
    remainCount: Math.max(0, totalCount - doneCount),
    totalMin,
    doneMin,
    remainMin,
    pct,
  }
}

export function computePriority(task) {
  const today = todayStr()
  const { remainMin, remainCount } = getTaskProgress(task)
  if (remainCount === 0) {
    return {
      quadrant: 'done',
      score: -1,
      daysLeft: daysBetween(today, task.deadline),
      dailyNeed: 0,
    }
  }
  const rawDays = daysBetween(today, task.deadline)
  const daysLeft = Math.max(1, rawDays + 1)
  const dailyNeed = Math.round(remainMin / daysLeft)
  const importance = task.importance || 'medium'
  const isImportant = importance === 'high'
  const isUrgent = rawDays <= 3 || dailyNeed >= 60

  let quadrant = 'P4'
  if (isUrgent && isImportant) quadrant = 'P1'
  else if (!isUrgent && isImportant) quadrant = 'P2'
  else if (isUrgent && !isImportant) quadrant = 'P3'

  const impScore = importance === 'high' ? 40 : importance === 'medium' ? 22 : 8
  const ddlScore = rawDays <= 0 ? 35 : Math.max(0, Math.round(35 - rawDays * 2.5))
  const densityScore = Math.min(25, Math.round(dailyNeed / 3.5))
  return {
    quadrant,
    score: Math.min(100, impScore + ddlScore + densityScore),
    daysLeft: rawDays,
    dailyNeed,
  }
}

export function todayStats(tasks) {
  const today = todayStr()
  let planned = 0
  let done = 0
  for (const t of tasks) {
    for (const m of t.microtasks) {
      if (m.dueDate && m.dueDate <= today) {
        if (m.dueDate === today || !m.completed) {
          planned += m.buffered
          if (m.completed) done += m.buffered
          else if (m.elapsed > 0) done += Math.min(m.elapsed, m.buffered)
        }
      }
    }
  }
  return { planned, done, remaining: Math.max(0, planned - done) }
}

// 按全局排期节奏排序今日（或后续候选）未完成微任务队列
export function getRecommendedQueue(tasks, strategy = 'balanced', { todayOnly = false } = {}) {
  const today = todayStr()
  let pool = []
  for (const task of tasks) {
    const pri = computePriority(task)
    for (const mt of task.microtasks) {
      if (mt.completed) continue
      const isDueToday = mt.dueDate && mt.dueDate <= today
      if (todayOnly && !isDueToday) continue
      pool.push({
        task,
        mt,
        isDueToday: isDueToday ? 0 : 1,
        priScore: pri.score,
        daysLeft: pri.daysLeft,
      })
    }
  }

  if (strategy === 'priority_front') {
    pool.sort((a, b) => {
      if (a.isDueToday !== b.isDueToday) return a.isDueToday - b.isDueToday
      if (b.priScore !== a.priScore) return b.priScore - a.priScore
      return a.mt.buffered - b.mt.buffered
    })
  } else if (strategy === 'ramp_up') {
    pool.sort((a, b) => {
      if (a.isDueToday !== b.isDueToday) return a.isDueToday - b.isDueToday
      if (a.mt.buffered !== b.mt.buffered) return a.mt.buffered - b.mt.buffered
      return b.priScore - a.priScore
    })
  } else {
    // balanced：先今日到期，再按截止远近与短时长均衡交错
    pool.sort((a, b) => {
      if (a.isDueToday !== b.isDueToday) return a.isDueToday - b.isDueToday
      if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft
      return a.mt.buffered - b.mt.buffered
    })
  }

  return pool
}
