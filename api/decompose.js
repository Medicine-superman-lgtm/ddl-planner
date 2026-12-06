// Vercel Serverless Function: /api/decompose
// 支持 BYOK（用户自有 Key 优先） -> Vercel 环境变量默认配置 -> 无配置返回 503
// 支持多模态参考（详细描述 + PDF/TXT 提取文本 + 压缩图片 Base64），并在非视觉模型报错时自动纯文本重试

const DEFAULT_BASE_URL = 'https://api.openai.com/v1'
const DEFAULT_MODEL = 'gpt-4o-mini'
const UPSTREAM_TIMEOUT_MS = 11500

function round5(x) {
  return Math.max(5, Math.round(x / 5) * 5)
}

function cleanStr(v, maxLen = 0) {
  if (typeof v !== 'string') return ''
  const s = v.trim()
  return maxLen > 0 && s.length > maxLen ? s.slice(0, maxLen) : s
}

function extractJson(text) {
  if (!text || typeof text !== 'string') return null
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const raw = fenced ? fenced[1].trim() : trimmed
  try {
    return JSON.parse(raw)
  } catch {
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1))
      } catch {
        return null
      }
    }
    return null
  }
}

function parseStepsFromPayload(payload) {
  const content = payload?.choices?.[0]?.message?.content || ''
  const parsed = extractJson(content)
  const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : []
  return rawSteps
    .filter((s) => s && (cleanStr(s.titleCn) || cleanStr(s.titleEn)))
    .slice(0, 20)
    .map((s) => {
      const nominal = round5(Math.min(45, Math.max(15, Number(s.nominal) || 30)))
      const buffered = Math.min(55, round5(nominal * 1.2))
      return {
        stageLabel: cleanStr(s.stage) || '执行',
        titleCn: cleanStr(s.titleCn) || cleanStr(s.titleEn),
        titleEn: cleanStr(s.titleEn) || cleanStr(s.titleCn),
        nominal,
        buffered,
      }
    })
}

async function callUpstream({
  endpoint,
  apiKey,
  model,
  systemPrompt,
  userContent,
  timeoutMs,
  disableThinking = false,
}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const requestBody = {
      model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      // 默认内置体验模型（如阿里云 qwen3.8-flash）显式关闭深度思考，提速并降低额度消耗
      ...(disableThinking ? { enable_thinking: false } : {}),
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!res.ok) {
      let errText = ''
      try {
        errText = await res.text()
      } catch {
        /* ignore */
      }
      return { ok: false, status: res.status, errText }
    }

    const payload = await res.json()
    return { ok: true, payload }
  } catch (err) {
    clearTimeout(timer)
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 502,
      isTimeout: err?.name === 'AbortError',
      errText: String(err?.message || ''),
    }
  }
}

function looksLikeVisionUnsupported(status, errText = '') {
  if (status === 400 || status === 422) return true
  const lower = errText.toLowerCase()
  return (
    lower.includes('image') ||
    lower.includes('vision') ||
    lower.includes('multimodal') ||
    lower.includes('content must be a string') ||
    lower.includes('unsupported')
  )
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, X-AI-Base-Url, X-AI-Api-Key, X-AI-Model',
  )

  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed', fallback: true })
  }

  const body = typeof req.body === 'string' ? extractJson(req.body) || {} : req.body || {}

  const customApiKey = cleanStr(body.customApiKey || req.headers['x-ai-api-key'])
  const customBaseUrl = cleanStr(body.customBaseUrl || req.headers['x-ai-base-url'])
  const customModel = cleanStr(body.customModel || req.headers['x-ai-model'])

  const envApiKey = cleanStr(process.env.AI_API_KEY)
  const envBaseUrl = cleanStr(process.env.AI_BASE_URL)
  const envModel = cleanStr(process.env.AI_MODEL)

  let apiKey = ''
  let baseUrl = ''
  let model = ''
  let source = ''

  if (customApiKey) {
    apiKey = customApiKey
    baseUrl = customBaseUrl || envBaseUrl || DEFAULT_BASE_URL
    model = customModel || envModel || DEFAULT_MODEL
    source = 'byok'
  } else if (envApiKey) {
    apiKey = envApiKey
    baseUrl = envBaseUrl || DEFAULT_BASE_URL
    model = envModel || DEFAULT_MODEL
    source = 'builtin'
  } else {
    return res.status(503).json({
      fallback: true,
      code: 'NO_AI_CONFIG',
      message: 'No AI configuration available.',
    })
  }

  const name = cleanStr(body.name, 200)
  if (!name) {
    return res.status(400).json({ error: 'Task name is required', fallback: true })
  }

  const type = cleanStr(body.type, 40) || 'custom'
  const deadline = cleanStr(body.deadline, 20) || ''
  const dailyMinutes = Number(body.dailyMinutes) || 120
  const importance = cleanStr(body.importance, 20) || 'medium'
  const daysLeft = Number(body.daysLeft) || 7

  const description = cleanStr(body.description, 4000)
  const extractedFileText = cleanStr(body.extractedFileText, 16000)
  const images = Array.isArray(body.images)
    ? body.images
        .filter((u) => typeof u === 'string' && u.startsWith('data:image/'))
        .slice(0, 2)
    : []

  const hasExtraContext = Boolean(description || extractedFileText || images.length > 0)

  const systemPrompt = [
    '你是 FocusFlow（DDL planner）的智能任务拆解专家。',
    '请根据用户的任务名称、类型、每日可投入时长与截止天数，将大任务拆解为 6 到 16 个具体、可执行、非格式化的微任务步骤。',
    hasExtraContext
      ? '用户还提供了详细描述、参考文档内容或截图：你必须严格贴合其中的具体要求、章节、评分标准、考点或困惑来定制每一步微任务，切勿泛泛而谈。'
      : '',
    '要求：',
    '1. 每个步骤必须有明确的动作动词和产出物，禁止出现“阶段 1/5”这类机械重复命名；建议分成 3–4 个清晰的阶段名（stage）。',
    '2. 优先拆成低压力的短时微步骤，每个步骤计划时长 nominal 建议为 15–30 分钟（必须在 15 到 45 分钟之间，5 的倍数）。',
    '3. 只返回严格合法的 JSON，不要输出任何额外解释或 Markdown。',
    '返回格式：{"steps":[{"stage":"简短阶段名(2-4字)","titleCn":"具体中文可执行步骤(10-28字)","titleEn":"Concrete English step","nominal":30}]}',
  ]
    .filter(Boolean)
    .join('\n')

  const promptLines = [
    `任务名称：${name}`,
    `任务类型：${type}`,
    `截止日期：${deadline}（剩余约 ${daysLeft} 天）`,
    `每日可投入：约 ${Math.round((dailyMinutes / 60) * 10) / 10} 小时`,
    `重要程度：${importance}`,
  ]
  if (description) {
    promptLines.push(`\n【用户详细描述 / 要求】\n${description}`)
  }
  if (extractedFileText) {
    promptLines.push(`\n【参考文档提取内容】\n${extractedFileText}`)
  }
  if (images.length > 0) {
    promptLines.push(`\n【参考图片】已附带 ${images.length} 张参考截图，请结合图片中的文字与要求进行精准拆解。`)
  }
  promptLines.push('\n请直接输出 JSON。')

  const userTextPrompt = promptLines.join('\n')
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const endpoint = normalizedBase.endsWith('/chat/completions')
    ? normalizedBase
    : `${normalizedBase}/chat/completions`
  const disableThinking = source === 'builtin'

  const multimodalContent =
    images.length > 0
      ? [
          { type: 'text', text: userTextPrompt },
          ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
        ]
      : userTextPrompt

  let visionFallback = false
  let result = await callUpstream({
    endpoint,
    apiKey,
    model,
    systemPrompt,
    userContent: multimodalContent,
    timeoutMs: images.length > 0 ? 7500 : UPSTREAM_TIMEOUT_MS,
    disableThinking,
  })

  // 视觉模型兼容性兜底：带图请求被拒（如模型不支持识图）时，自动用纯文本重试一次
  if (!result.ok && images.length > 0 && !result.isTimeout && looksLikeVisionUnsupported(result.status, result.errText)) {
    visionFallback = true
    const textOnlyPrompt = userTextPrompt.replace(
      /\n【参考图片】[\s\S]*?(?=\n请直接输出 JSON。)/,
      '',
    )
    result = await callUpstream({
      endpoint,
      apiKey,
      model,
      systemPrompt,
      userContent: textOnlyPrompt,
      timeoutMs: 8500,
      disableThinking,
    })
  }

  if (!result.ok) {
    return res.status(result.isTimeout ? 504 : 502).json({
      fallback: true,
      code: result.isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_HTTP_ERROR',
      status: result.status,
    })
  }

  const steps = parseStepsFromPayload(result.payload)
  if (steps.length < 2) {
    return res.status(502).json({
      fallback: true,
      code: 'AI_INVALID_JSON',
    })
  }

  return res.status(200).json({
    fallback: false,
    source,
    model,
    visionFallback,
    steps,
  })
}
