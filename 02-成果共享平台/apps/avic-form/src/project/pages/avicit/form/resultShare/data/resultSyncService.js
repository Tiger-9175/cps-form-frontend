/**
 * 数据同步（SQL 映射采集）数据服务
 * 接口契约：/result-sync/{config|probe|preview|execute|log}
 *
 * ★ 与「字段配置」联动：保存映射会锁定/解锁字段定义（SOURCE_TYPE），
 *   故写操作后需失效字段定义缓存，否则页面仍显示旧的锁定状态。
 */
import { get, post, del } from '../utils/request'
import { invalidateCache } from '../utils/cacheUtils'

const API_URL = '/result-sync/'
const FIELD_STORE = 'resultFieldDef'

export default {
  /** 取该成果类型的同步配置（未配置返回 null） */
  async getConfig(categoryId) {
    if (categoryId === null || categoryId === undefined || categoryId === '') return null
    const res = await get(API_URL + 'config', { categoryId })
    return res.data || null
  },

  /** 保存配置（覆盖式：提交的 mappings 即最终映射集合） */
  async saveConfig(payload) {
    const res = await post(API_URL + 'config', this._toBackend(payload))
    invalidateCache(FIELD_STORE)
    return res
  },

  /** 删除配置（同时解锁全部关联字段，历史采集值保留） */
  async removeConfig(categoryId) {
    const res = await del(API_URL + 'config', { categoryId })
    invalidateCache(FIELD_STORE)
    return res
  },

  /** 解析源 SQL 的列（不取数据） */
  async probe(sourceSql) {
    const res = await post(API_URL + 'probe', { sourceSql })
    return res.data || []
  },

  /** 试运行：取前 N 行（不写任何业务表） */
  async preview(sourceSql, limit) {
    const res = await post(API_URL + 'preview', { sourceSql, limit: limit || 20 })
    return res.data || { columns: [], rows: [], rowCount: 0, truncated: false }
  },

  /** 执行一次增量同步 */
  async execute(categoryId) {
    const res = await post(API_URL + 'execute?categoryId=' + encodeURIComponent(categoryId))
    invalidateCache(FIELD_STORE)
    return res.data || null
  },

  /** 最近执行日志 */
  async logs(categoryId, limit) {
    const res = await get(API_URL + 'log', { categoryId, limit: limit || 20 })
    return res.data || []
  },

  /** 前端 → 后端 DTO：isPk 布尔转 '1'/'0' 由后端 Boolean 承接，此处保持布尔 */
  _toBackend(p) {
    if (!p) return p
    const out = { ...p }
    out.mappings = (p.mappings || []).map(m => ({
      sourceColumn: m.sourceColumn,
      fieldKey: m.fieldKey || null,
      isPk: !!m.isPk,
      semanticRole: m.semanticRole || 'NONE',
      sortNo: m.sortNo
    }))
    return out
  }
}
