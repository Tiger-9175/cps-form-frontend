/**
 * 成果种类树数据服务
 * 接口契约：架构设计 §7.1 #1-7 · 类级前缀 /result-category
 */
import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'
import { normalizeCategory } from '../utils/fieldType'

const API_URL = '/result-category/'
const STORE = 'resultCategory'
const TTL = 10 * 60 * 1000 // 种类树不常变，10 分钟

export default {
  /** 三层种类树（后端 Java buildTree，不用 CONNECT BY） */
  async getTree() {
    return cacheGet(STORE, 'tree', async () => {
      const res = await get(API_URL + 'tree')
      return (res.data || []).map(normalizeCategory)
    }, TTL)
  },

  /** 扁平列表 */
  async getList() {
    return cacheGet(STORE, 'list', async () => {
      const res = await get(API_URL + 'list')
      return (res.data || []).map(normalizeCategory)
    }, TTL)
  },

  /** 详情 */
  async getDetail(id) {
    const res = await get(API_URL + id)
    return normalizeCategory(res.data || {})
  },

  /** 新增（校验层级/父子） */
  async create(data) {
    const res = await post(API_URL, this._toBackend(data))
    invalidateCache(STORE)
    return res
  },

  /** 编辑（categoryCode 不可改） */
  async update(id, data) {
    const payload = this._toBackend(data)
    delete payload.categoryCode
    const res = await put(API_URL + id, payload)
    invalidateCache(STORE)
    return res
  },

  /** 删除（预置禁删 / 有子节点或成果则拒） */
  async remove(id) {
    const res = await del(API_URL + id)
    invalidateCache(STORE)
    return res
  },

  /** 枚举码表（层级/状态），供前端渲染 */
  async getConfig() {
    return cacheGet(STORE, 'config', async () => {
      const res = await get(API_URL + 'config')
      return res.data || {}
    }, TTL)
  },

  /** 递归展平（父 / 子 前缀），供下拉与统计使用 */
  flattenTree(nodes, prefix = '') {
    let out = []
    ;(nodes || []).forEach(n => {
      const label = prefix ? `${prefix} / ${n.categoryName}` : n.categoryName
      out.push({ id: n.id, categoryCode: n.categoryCode, categoryName: label, levelNo: n.levelNo, canHoldData: n.canHoldData })
      if (n.children && n.children.length) {
        out = out.concat(this.flattenTree(n.children, label))
      }
    })
    return out
  },

  /** 转 a-tree 结构（1.7.8 默认字段 title/key/children） */
  toTreeData(nodes) {
    return (nodes || []).map(n => ({
      title: n.categoryName,
      key: String(n.id),
      scopedSlots: { title: 'title' },
      categoryId: n.id,
      categoryCode: n.categoryCode,
      canHoldData: n.canHoldData,
      isSystem: n.isSystem,
      status: n.status,
      raw: n,
      children: n.children && n.children.length ? this.toTreeData(n.children) : undefined
    }))
  },

  /** 前端字段 → 后端 DTO */
  _toBackend(d) {
    if (!d) return d
    const out = { ...d }
    // 布尔 → '1'/'0'（后端 CHAR(1) 语义，对齐基线 §12.1）
    ;['canHoldData', 'isSystem', 'allowUserUpload', 'allowUserCreate'].forEach(k => {
      if (out[k] === true) out[k] = '1'
      else if (out[k] === false) out[k] = '0'
    })
    delete out.children
    delete out.raw
    return out
  }
}
