/**
 * 共享请求缓存工具
 *
 * 使用方式:
 *   import { cacheGet, invalidateCache } from '../utils/cacheUtils'
 *   const data = await cacheGet('resultCategory', 'tree', () => svc.getTree(), 10 * 60 * 1000)
 */

const stores = {} // namespace → Map<key, { data, timestamp }>

/**
 * 缓存 GET 请求（无参数或固定 key）
 * @param {string} storeName - 缓存命名空间（如 'resultCategory'）
 * @param {string} key - 缓存 key
 * @param {Function} fetchFn - 请求函数
 * @param {number} ttl - 过期时间（毫秒），默认 5 分钟
 */
export async function cacheGet(storeName, key, fetchFn, ttl = 5 * 60 * 1000) {
  if (!stores[storeName]) stores[storeName] = new Map()
  const store = stores[storeName]
  const cached = store.get(key)
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data
  }
  const data = await fetchFn()
  store.set(key, { data, timestamp: Date.now() })
  return data
}

/**
 * 清除指定命名空间的所有缓存
 * @param {string} storeName - 缓存命名空间
 */
export function invalidateCache(storeName) {
  if (stores[storeName]) {
    stores[storeName].clear()
  }
}

/**
 * 清除所有缓存
 */
export function clearAllCache() {
  Object.keys(stores).forEach(k => delete stores[k])
}
