import { uid } from './format'

export const MAX_FILES = 2
export const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10MB
export const MAX_TEXT_CHARS = 10000
const MAX_IMAGE_DIM = 1280
const IMAGE_QUALITY = 0.75

export const ACCEPT_ATTR =
  '.jpg,.jpeg,.png,.webp,.pdf,.txt,.md,image/jpeg,image/png,image/webp,application/pdf,text/plain,text/markdown'

function detectKind(file) {
  const name = (file.name || '').toLowerCase()
  const mime = (file.type || '').toLowerCase()
  if (
    mime === 'image/jpeg' ||
    mime === 'image/png' ||
    mime === 'image/webp' ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return 'image'
  }
  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf'
  }
  if (
    mime === 'text/plain' ||
    mime === 'text/markdown' ||
    name.endsWith('.txt') ||
    name.endsWith('.md')
  ) {
    return 'text'
  }
  return null
}

function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('READ_FAILED'))
    reader.readAsText(file, 'utf-8')
  })
}

async function extractPdfText(file) {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default

  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: buffer })
  const pdf = await loadingTask.promise

  let collected = ''
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item) => (typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (pageText) {
      collected += (collected ? '\n' : '') + pageText
    }
    if (collected.length >= MAX_TEXT_CHARS) break
  }

  return collected
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        let { naturalWidth: w, naturalHeight: h } = img
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl)
          reject(new Error('IMAGE_DECODE_FAILED'))
          return
        }
        const maxSide = Math.max(w, h)
        if (maxSide > MAX_IMAGE_DIM) {
          const scale = MAX_IMAGE_DIM / maxSide
          w = Math.round(w * scale)
          h = Math.round(h * scale)
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        // 填充白底，防止透明 PNG 转 JPEG 变黑
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', IMAGE_QUALITY)
        URL.revokeObjectURL(objectUrl)
        resolve({ dataUrl, width: w, height: h })
      } catch (err) {
        URL.revokeObjectURL(objectUrl)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('IMAGE_DECODE_FAILED'))
    }
    img.src = objectUrl
  })
}

/**
 * 预处理单个上传文件：
 * - 校验大小（<=10MB）与格式（JPG/PNG/WebP/PDF/TXT/MD）
 * - PDF 用 pdfjs-dist 提取文本并截断至前 10,000 字
 * - TXT/MD 用 FileReader 读取并截断至前 10,000 字
 * - 图片用 canvas 等比压缩至最长边 <=1280px（JPEG 0.75）
 */
export async function processReferenceFile(file) {
  if (!file) throw new Error('UNSUPPORTED_TYPE')
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('FILE_TOO_LARGE')
  }
  const kind = detectKind(file)
  if (!kind) {
    throw new Error('UNSUPPORTED_TYPE')
  }

  if (kind === 'image') {
    const { dataUrl, width, height } = await compressImage(file)
    return {
      id: uid(),
      kind: 'image',
      name: file.name,
      size: file.size,
      dataUrl,
      width,
      height,
    }
  }

  const rawText = kind === 'pdf' ? await extractPdfText(file) : await readTextFile(file)
  const cleaned = rawText.replace(/\u0000/g, '').trim()
  const truncated = cleaned.length > MAX_TEXT_CHARS
  const text = truncated ? cleaned.slice(0, MAX_TEXT_CHARS) : cleaned

  return {
    id: uid(),
    kind,
    name: file.name,
    size: file.size,
    text,
    charCount: text.length,
    truncated,
  }
}

export function packFilesForAi(files) {
  const textParts = []
  const images = []
  const attachmentNames = []

  for (const f of files || []) {
    if (f.name) attachmentNames.push(f.name)
    if (f.kind === 'image' && f.dataUrl) {
      images.push(f.dataUrl)
    } else if ((f.kind === 'pdf' || f.kind === 'text') && f.text) {
      textParts.push(`【参考文件：${f.name}】\n${f.text}`)
    }
  }

  const extractedFileText = textParts.join('\n\n').slice(0, MAX_TEXT_CHARS * 2)
  return { extractedFileText, images, attachmentNames }
}
