/**
 * 字典数据服务（字典 + 字典项）
 * 接口契约：架构设计 §7.1 #35-40
 */
import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'

const API_URL = '/result-dict/'
const STORE = 'resultDict'
const TTL = 10 * 60 * 1000

export default {
  /** 字典列表 */
  async list() {
    return cacheGet(STORE, 'list', async () => {
      const res = await get(API_URL + 'list')
      return res.data || []
    }, TTL)
  },

  /** 字典项（下拉源） */
  async items(dictCode) {
    if (!dictCode) return []
    return cacheGet(STORE, 'items:' + dictCode, async () => {
      const res = await get(API_URL + 'items', { dictCode })
      return (res.data || []).map(it => ({
        value: it.itemValue != null ? it.itemValue : it.value,
        label: it.itemLabel != null ? it.itemLabel : it.label,
        raw: it
      }))
    }, TTL)
  },

  /** 新增字典（P1） */
  async create(data) {
    const res = await post(API_URL, data)
    invalidateCache(STORE)
    return res
  },

  /** 编辑字典 */
  async update(id, data) {
    const res = await put(API_URL + id, data)
    invalidateCache(STORE)
    return res
  },

  /** 新增字典项 */
  async createItem(data) {
    const res = await post(API_URL + 'item', data)
    invalidateCache(STORE)
    return res
  },

  /** 删除字典项 */
  async removeItem(id) {
    const res = await del(API_URL + 'item/' + id)
    invalidateCache(STORE)
    return res
  }
}
