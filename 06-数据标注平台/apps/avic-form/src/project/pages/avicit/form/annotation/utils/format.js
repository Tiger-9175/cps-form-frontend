/** 展示层格式化工具 */

/**
 * 门户与独立后端对 Date 的序列化不同：
 * 独立运行是 "yyyy-MM-dd HH:mm:ss"，宿主 Jackson 可能输出 ISO
 * "2026-12-09T04:51:00.000+08:00"。展示前统一归一化。
 */
function normalizeDate(value) {
  return String(value)
    .replace('T', ' ')
    .replace(/\.\d+/, '')
    .replace(/(Z|[+-]\d{2}:?\d{2})$/, '')
}

export function fmtDate(value) {
  if (!value) return '-'
  return normalizeDate(value).slice(0, 16)
}

export function fmtDay(value) {
  if (!value) return '-'
  return normalizeDate(value).slice(0, 10)
}

export function fmtMoney(value) {
  if (value === null || value === undefined || value === '') return '0.00'
  return Number(value).toFixed(2)
}

export function fmtPoints(value) {
  const n = Number(value || 0)
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function pct(part, total) {
  if (!total) return 0
  return Math.min(100, Math.round((Number(part || 0) / Number(total)) * 100))
}

export function daysLeft(deadline) {
  if (!deadline) return null
  const end = new Date(String(deadline).replace(/-/g, '/')).getTime()
  if (isNaN(end)) return null
  const diff = end - Date.now()
  return Math.ceil(diff / (24 * 3600 * 1000))
}

export function fileSize(bytes) {
  if (!bytes) return '-'
  const units = ['B', 'KB', 'MB', 'GB']
  let n = Number(bytes)
  let i = 0
  while (n >= 1024 && i < units.length - 1) {
    n = n / 1024
    i++
  }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function shortText(text, len) {
  if (!text) return ''
  const s = String(text)
  return s.length > len ? s.slice(0, len) + '…' : s
}

/** 安全解析 JSON 字符串，失败返回 null */
export function parseJson(text) {
  if (!text) return null
  if (typeof text === 'object') return text
  try {
    return JSON.parse(text)
  } catch (e) {
    return null
  }
}
