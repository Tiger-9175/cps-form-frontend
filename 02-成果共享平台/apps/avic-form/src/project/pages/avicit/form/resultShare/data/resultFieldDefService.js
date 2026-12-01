/**
 * 字段定义 / 字段选项数据服务
 * 接口契约：架构设计 §7.1 #8-19 · 类级前缀 /result-field-def、/result-field-option
 */
import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'
import { normalizeFieldDef } from '../utils/fieldType'

const API_URL = '/result-field-def/'
const OPTION_URL = '/result-field-option/'
const STORE = 'resultFieldDef'
const TTL = 10 * 60 * 1000

const boolKeys = ['isRequired', 'showInList', 'showInForm', 'showInDetail', 'isFilterable', 'isSearchable', 'isDefaultSort', 'isSystem']

export default {
  /** 某分类下的字段定义列表 */
  async listByCategory(categoryId) {
    if (categoryId === null || categoryId === undefined || categoryId === '') return []
    return cacheGet(STORE, 'list:' + categoryId, async () => {
      const res = await get(API_URL + 'list', { categoryId })
      return (res.data || []).map(normalizeFieldDef)
    }, TTL)
  },

  /** 字段详情 */
  async getDetail(id) {
    const res = await get(API_URL + id)
    return normalizeFieldDef(res.data || {})
  },

  /** 新增字段（后端生成 fieldKey） */
  async create(data) {
    const res = await post(API_URL, this._toBackend(data))
    invalidateCache(STORE)
    return res
  },

  /** 编辑字段（fieldKey 不可改） */
  async update(id, data) {
    const payload = this._toBackend(data)
    delete payload.fieldKey
    const res = await put(API_URL + id, payload)
    invalidateCache(STORE)
    return res
  },

  /** 上架 / 停用（status: ENABLED | DISABLED） */
  async setStatus(id, status) {
    const res = await put(API_URL + id + '/status', { status })
    invalidateCache(STORE)
    return res
  },

  /** 批量排序 */
  async sort(ids) {
    const res = await put(API_URL + 'sort', { ids })
    invalidateCache(STORE)
    return res
  },

  /** 从父节点继承字段（复制一份，非引用） */
  async inherit(categoryId, fromCategoryId) {
    const res = await post(API_URL + 'inherit', { categoryId, fromCategoryId })
    invalidateCache(STORE)
    return res
  },

  /** 改字段类型（三步走：影响量 / 试转换 / 确认） */
  async changeType(id, fieldType, confirm) {
    const res = await put(API_URL + id + '/type', { fieldType, confirm: confirm ? '1' : '0' })
    invalidateCache(STORE)
    return res
  },

  // ===== 字段选项（静态枚举） =====

  async listOptions(fieldId) {
    return cacheGet(STORE, 'options:' + fieldId, async () => {
      const res = await get(OPTION_URL + 'list', { fieldId })
      return res.data || []
    }, TTL)
  },

  async createOption(data) {
    const res = await post(OPTION_URL, data)
    invalidateCache(STORE)
    return res
  },

  async updateOption(id, data) {
    const res = await put(OPTION_URL + id, data)
    invalidateCache(STORE)
    return res
  },

  async removeOption(id) {
    const res = await del(OPTION_URL + id)
    invalidateCache(STORE)
    return res
  },

  /** 前端 → 后端 DTO（布尔转 '1'/'0'；剔除前端派生字段） */
  _toBackend(d) {
    if (!d) return d
    const out = { ...d }
    // 派生/只读标记不属于更新 DTO，避免污染后端入参
    delete out.syncLocked
    delete out.sourceType
    delete out.syncConfigId
    boolKeys.forEach(k => {
      if (out[k] === true) out[k] = '1'
      else if (out[k] === false) out[k] = '0'
    })
    if (out.optionsSource === 'NONE') out.dictCode = null
    if (out.optionsSource !== 'STATIC') delete out.options
    return out
  }
}
