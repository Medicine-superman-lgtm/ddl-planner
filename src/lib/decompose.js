import { todayStr, addDays, daysBetween } from './dates'
import { uid, round5, clamp } from './format'

// v4：已移除本地规则模板拆解引擎。拆解来源只有两种：
//  1) AI 智能拆解（云函数返回具体步骤）
//  2) 手动拆解（用户自定义阶段 + 占比，系统按可用总时长换算）
export const TYPES = ['paper', 'exam', 'speech', 'custom']
export const STRATEGIES = ['balanced', 'priority_front', 'ramp_up']
export const IMPORTANCES = ['high', 'medium', 'low']
export const MAX_PHASES = 8

export function getMicrotaskLabel(mt, lang, t) {
  if (lang === 'en' && mt.titleEn) return mt.titleEn
  if (lang !== 'en' && mt.titleCn) return mt.titleCn
  return mt.titleCn || mt.titleEn || t(mt.stage)
}

// ---------- 排期 ----------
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
      weights.push(0.65 + 0.65 * Math.sin(ratio * Math.PI))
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
// A) AI 返回的具体步骤 -> 任务
export function createTaskFromSteps({
  id,
  name,
  type,
  deadline,
  importance = 'medium',
  strategy = 'balanced',
  steps,
  aiSource = 'ai_builtin',
  aiModel = '',
  descriptionSummary = '',
  attachmentNames = [],
}) {
  const raw = steps.map((s, i) => ({
    id: uid(),
    stage: s.stageLabel || '',
    stageIndex: i + 1,
    stageCount: steps.length,
    titleCn: s.titleCn,
    titleEn: s.titleEn,
    nominal: s.nominal,
    buffered: s.buffered,
    dueDate: null,
    completed: false,
    elapsed: 0,
  }))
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
    microtasks: scheduleMicrotasks(raw, deadline, {
      strategy,
      startDate: todayStr(),
      importance,
    }),
  }
}

// 距 DDL 可用总分钟数 = (含今天的天数) × 每日分钟数
export function availableMinutes(deadline, dailyMinutes) {
  const days = Math.max(1, daysBetween(todayStr(), deadline) + 1)
  return days * Math.max(0, Math.round(dailyMinutes))
}

// B) 手动拆解：自定义阶段 + 百分比 -> 按可用总时长换算耗时并排期
export function createManualTask({
  id,
  name,
  type,
  deadline,
  importance = 'medium',
  strategy = 'balanced',
  phases,
  dailyMinutes = 120,
}) {
  const totalMin = availableMinutes(deadline, dailyMinutes)
  const weightSum = phases.reduce((s, p) => s + Math.max(0, p.weight), 0) || 1

  const phaseList = []
  const raw = []
  for (const p of phases) {
    const w = Math.max(0, p.weight)
    const minutes = w === 0 ? 0 : Math.max(15, round5((totalMin * w) / weightSum))
    const phase = {
      id: p.id || uid(),
      name: p.name,
      weight: w,
      minutes,
    }
    phaseList.push(phase)
    if (minutes === 0) continue

    // 每块 25–90 分钟，单阶段最多约 10 块
    const size = clamp(Math.ceil(minutes / 10 / 5) * 5, 25, 90)
    const count = Math.max(1, Math.ceil(minutes / size))
    const each = Math.max(5, round5(minutes / count))
    for (let i = 1; i <= count; i++) {
      const title = count > 1 ? `${p.name} · ${i}/${count}` : p.name
      raw.push({
        id: uid(),
        phaseId: phase.id,
        stage: p.name,
        stageIndex: i,
        stageCount: count,
        titleCn: title,
        titleEn: title,
        nominal: each,
        buffered: each,
        dueDate: null,
        completed: false,
        elapsed: 0,
      })
    }
  }

  return {
    id: id || uid(),
    name,
    type,
    deadline,
    importance,
    aiSource: 'manual',
    dailyMinutes: Math.round(dailyMinutes),
    phases: phaseList,
    createdAt: new Date().toISOString(),
    microtasks: scheduleMicrotasks(raw, deadline, {
      strategy,
      startDate: todayStr(),
      importance,
    }),
  }
}

// ---------- 动态应变 ----------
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
  if (task.deadline <= today) return { task, deferredCount: 0, reason: 'at_deadline' }
  const daysLeft = daysBetween(tomorrow, task.deadline) + 1
  return {
    task: {
      ...task,
      microtasks: scheduleMicrotasks(task.microtasks, task.deadline, {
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

export function rebalanceTask(task, strategy = 'balanced') {
  return {
    ...task,
    microtasks: scheduleMicrotasks(task.microtasks, task.deadline, {
      strategy,
      startDate: todayStr(),
      importance: task.importance || 'medium',
    }),
  }
}

// ---------- 统计 / 优先级 ----------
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
      isUrgent: false,
      isImportant: task.importance === 'high',
    }
  }
  const rawDays = daysBetween(today, task.deadline)
  const daysLeft = Math.max(1, rawDays + 1)
  const dailyNeed = Math.round(remainMin / daysLeft)
  const importance = task.importance || 'medium'
  const isImportant = importance === 'high'
  const isUrgent = rawDays <= 3 || dailyNeed >= 90

  let quadrant = 'P4'
  if (isUrgent && isImportant) quadrant = 'P1'
  else if (!isUrgent && isImportant) quadrant = 'P2'
  else if (isUrgent && !isImportant) quadrant = 'P3'

  const impScore = importance === 'high' ? 40 : importance === 'medium' ? 20 : 5
  const ddlScore = rawDays <= 0 ? 35 : Math.max(0, Math.round(35 - rawDays * 2.2))
  const densityScore = Math.min(25, Math.round(dailyNeed / 4.5))
  return {
    quadrant,
    score: Math.min(100, impScore + ddlScore + densityScore),
    daysLeft: rawDays,
    dailyNeed,
    isUrgent,
    isImportant,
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

export function loadLevel(planned, dailyMinutes) {
  const ratio = planned / Math.max(1, dailyMinutes)
  if (ratio <= 0.75) return 'easy'
  if (ratio <= 1.0) return 'tight'
  return 'overload'
}

export function recommendMicrotask(tasks) {
  const today = todayStr()
  let pool = []
  for (const t of tasks) {
    const pri = computePriority(t)
    for (const m of t.microtasks) {
      if (!m.completed && m.dueDate && m.dueDate <= today) {
        pool.push({ task: t, mt: m, priScore: pri.score })
      }
    }
  }
  if (pool.length === 0) {
    for (const t of tasks) {
      const pri = computePriority(t)
      for (const m of t.microtasks) {
        if (!m.completed) pool.push({ task: t, mt: m, priScore: pri.score })
      }
    }
  }
  if (pool.length === 0) return null
  pool.sort((a, b) => {
    const aSmall = a.mt.nominal <= 15 ? 0 : 1
    const bSmall = b.mt.nominal <= 15 ? 0 : 1
    if (aSmall !== bSmall) return aSmall - bSmall
    if (a.mt.buffered !== b.mt.buffered) return a.mt.buffered - b.mt.buffered
    return b.priScore - a.priScore
  })
  return pool[0]
}
