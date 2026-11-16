/**
 * 关系数据统一数据服务
 *
 * 核心职责：作为关系配置数据的唯一数据来源
 *
 * 统一原则：
 *   - 原有的 /relation/list（全量）、/relations/approved（已审批）统一为 /relation/page + status 参数
 *   - 分页查询：getList(params) → /relation/page
 *   - 全量查询：getAllList() → /relation/page?pageSize=9999（内部分页拉取）
 *   - 已审批关系：getApprovedRelations() → 内部调用 getList({ status: 'APPROVED' })
 *
 * 缓存策略：
 *   - 全量关系列表缓存，可通过 refresh 强制刷新
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

/** 全量关系列表缓存 */
let allRelationListCache = null

/** 已审批关系列表缓存 */
let approvedRelationListCache = null

export default {
  // -------- 查询 --------

  /**
   * 分页查询关系列表
   * @param {Object} params - { status, keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get('/relation/page', {
      status: params.status || '',
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    // 后端返回 { success, data: [...], total, pageNum, pageSize }（扁平格式）
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 获取全量关系列表（带缓存）
   * 统一替代 /relation/list 接口
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Array<Object>>} 全量关系列表
   */
  async getAllList(force = false) {
    if (allRelationListCache && !force) {
      return allRelationListCache
    }
    // 接口收口：统一走 /relation/page（扁平格式：{ success, data: [...], total }）
    const res = await get('/relation/page', { pageNum: 1, pageSize: 9999 })
    allRelationListCache = res.data || []
    return allRelationListCache
  },

  /**
   * 获取已审批通过的关系列表（带缓存）
   * 统一替代 /relations/approved 接口
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Array<Object>>} 已审批关系列表
   */
  async getApprovedRelations(force = false) {
    if (approvedRelationListCache && !force) {
      return approvedRelationListCache
    }
    // 服务端过滤 APPROVED 状态，避免全量拉取后前端过滤
    const res = await this.getList({ status: 'APPROVED', pageSize: 9999 })
    approvedRelationListCache = res.data || []
    return approvedRelationListCache
  },

  /**
   * 按子表查询关系（含软删除记录）
   * 用于字段下拉「已配置/曾配置」标记的按需加载，替代 pageSize=9999 全量拉取
   * @param {string} childTable - 子表名
   * @returns {Promise<Array<Object>>} 该子表的所有关系记录
   */
  async getRelationsByChildTable(childTable) {
    if (!childTable) return []
    const res = await get('/relation/by-child-table', { childTable })
    return res.data || []
  },

  /**
   * 获取关系操作日志（分页）
   * @param {Object} params - { relationId, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getOperationLogs(params = {}) {
    const res = await get('/relation/operation-logs', {
      relationId: params.relationId || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    // 后端返回 { success, data: [...], total, pageNum, pageSize }（扁平格式）
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  // -------- 审批相关 --------

  /**
   * 获取待审批关系列表（分页）
   * @param {Object} params - { keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getPendingReview(params = {}) {
    const res = await get('/relation/pending-review', {
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    // 后端返回 { success, data: [...], total }（后端真分页）
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 获取审批历史（分页）
   * @param {Object} params - { keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getReviewHistory(params = {}) {
    const res = await get('/relation/review-history', {
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    // 后端返回 { success, data: [...], total }（后端真分页）
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  // -------- 写操作 --------

  /**
   * 新增关系
   * @param {Object} data - 关系数据
   * @returns {Promise<Object>} 接口响应
   */
  async add(data) {
    return await post('/relation/add', data)
  },

  /**
   * 批量新增关系
   * @param {Object} data - { relations: [], skipDuplicate: boolean }
   * @returns {Promise<Object>} 接口响应
   */
  async batchAdd(data) {
    return await post('/relation/batch-add', data)
  },

  /**
   * 更新关系
   * @param {Object} data - 关系数据（含 id）
   * @returns {Promise<Object>} 接口响应
   */
  async update(data) {
    return await put('/relation/update', data)
  },

  /**
   * 删除关系（逻辑删除）
   * @param {string|number} id - 关系 ID
   * @returns {Promise<Object>} 接口响应
   */
  async delete(id) {
    return await del(`/relation/delete/${id}`)
  },

  /**
   * 批量删除关系
   * @param {Array<string|number>} ids - 关系 ID 数组
   * @returns {Promise<Object>} 接口响应
   */
  async batchDelete(ids) {
    return await post('/relation/batch-delete', { ids })
  },

  /**
   * 恢复关系（撤销删除）
   * @param {string|number} id - 关系 ID
   * @returns {Promise<Object>} 接口响应
   */
  async restore(id) {
    return await put(`/relation/restore/${id}`)
  },

  /**
   * 批量恢复关系
   * @param {Array<string|number>} ids - 关系 ID 数组
   * @returns {Promise<Object>} 接口响应
   */
  async batchRestore(ids) {
    return await post('/relation/batch-restore', { ids })
  },

  /**
   * 确认审批
   * @param {import('../types/dataGovernance').RelationReviewReq} data - { relationId, action, remark }
   * @returns {Promise<Object>} 接口响应
   */
  async confirmReview(data) {
    return await post('/relation/confirm-review', data)
  },

  /**
   * 批量审批
   * @param {Object} data - { ids, action, remark }
   * @returns {Promise<Object>} 接口响应
   */
  async batchApprove(data) {
    return await post('/relation/batch-approve', data)
  },

  /**
   * 自动发现关系
   * @param {Object} payload - 发现参数
   * @returns {Promise<Object>} 接口响应
   */
  async autoDiscover(payload) {
    return await post('/relation/auto-discover', payload, { timeout: 300000 })
  },

  /**
   * 从SQL脚本解析血缘关系
   * @param {string} sqlText - ETL SQL脚本内容
   * @returns {Promise<Object>} 解析结果
   */
  async importSqlLineage(sqlText) {
    return await post('/relation/import-sql-lineage', { sqlText }, { timeout: 60000 })
  },

  /**
   * 血缘关系流向合规预检
   * 在新增血缘关系前，校验源表（parentTable/上游）→ 目标表（childTable/下游）的分层流向是否合规
   * @param {string} sourceTable - 源表名（parentTable/上游）
   * @param {string} targetTable - 目标表名（childTable/下游）
   * @returns {Promise<Object>} 校验结果 { overallStatus, summary, checks }
   */
  async checkFlow(sourceTable, targetTable) {
    return await get('/relation/check-flow', { sourceTable, targetTable })
  },

  // -------- 缓存管理 --------

  /**
   * 清除关系数据缓存
   * 在增删改操作后应调用
   */
  clearCache() {
    allRelationListCache = null
    approvedRelationListCache = null
  },

  /**
   * 写操作后刷新缓存（自动清除，下次读取时重新拉取）
   */
  refresh() {
    this.clearCache()
  }
}
