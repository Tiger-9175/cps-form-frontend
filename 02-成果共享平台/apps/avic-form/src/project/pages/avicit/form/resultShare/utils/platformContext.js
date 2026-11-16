/**
 * 平台上下文（admin / business）—— 跨模块共享「当前端角色」。
 *
 * <h3>为什么需要它</h3>
 * 后端 `RequestContext.platform()` 依请求头 `X-Platform` 判定调用方是管理端还是业务端，
 * 进而决定 `RESULT_CATEGORY.ALLOW_USER_CREATE` / `ALLOW_USER_UPLOAD` 这两道权限门是否放行
 * （见 02-架构设计 §3.2.5）。而前端 `currentPlatform` 只是 `ResultIndex.vue` 的组件态
 * （默认 'entry'，点平台卡片或从深链参数才变），且**不会写进 URL**；
 * `request.js` 是纯模块、拿不到该组件态 —— 若不下发 `X-Platform`，
 * 后端会把所有请求按 business 处理，管理端写操作（新增成果、保存字段配置…）
 * 会一律返回「您没有该操作权限」。
 *
 * 故用本模块做单一数据源：ResultIndex 变化时 setPlatform()，request.js 取值时 getPlatform()。
 * 取值优先级：内存 > URL query(platform) > localStorage > 缺省 business。
 *
 * @author Result_Share Team
 * @since 2026-09-23
 */

// ★ 改造点 12：localStorage 键统一加平台前缀 'rs:'，与 avic 宿主隔离（原 'rs-platform'）。
const STORAGE_KEY = 'rs:platform'

/** 内存中的当前平台（仅 'admin' / 'business' 有效，'entry' 视为未知） */
let memoryPlatform = null

/**
 * 归一化平台值：只有 'admin' / 'business' 是合法角色，其余返回 null（表示未知）。
 * @param {string} value 原始值
 * @returns {string|null}
 */
function normalize(value) {
  if (value === 'admin') return 'admin'
  if (value === 'business') return 'business'
  return null
}

/**
 * 设置当前平台。传入 'entry' 或非法值表示「未知」，只清内存、不覆盖已持久化的值。
 * @param {string} value 'admin' | 'business' | 'entry' | 其他
 */
export function setPlatform(value) {
  const p = normalize(value)
  memoryPlatform = p
  if (p) {
    try {
      window.localStorage.setItem(STORAGE_KEY, p)
    } catch (e) {
      /* 隐私模式下 localStorage 不可用，忽略 */
    }
  }
}

/**
 * 取当前平台，缺省 `business`（与后端 RequestContext 的缺省一致）。
 * @returns {string} 'admin' | 'business'
 */
export function getPlatform() {
  if (memoryPlatform) return memoryPlatform

  // 深链形态：/result-center?platform=admin&menu=...&embed=1
  try {
    const search = (typeof window !== 'undefined' && window.location && window.location.search) || ''
    const m = search.match(/[?&]platform=([^&]+)/)
    if (m) {
      const fromUrl = normalize(decodeURIComponent(m[1]))
      if (fromUrl) return fromUrl
    }
  } catch (e) {
    /* 忽略 */
  }

  try {
    const fromStorage = normalize(window.localStorage.getItem(STORAGE_KEY))
    if (fromStorage) return fromStorage
  } catch (e) {
    /* 忽略 */
  }

  return 'business'
}

export default { setPlatform, getPlatform }
