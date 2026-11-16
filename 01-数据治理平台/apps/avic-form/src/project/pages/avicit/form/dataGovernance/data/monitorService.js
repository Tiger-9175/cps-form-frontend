/**
 * 监控数据统一数据服务
 *
 * 核心职责：作为仪表盘统计、变更日志、问题分布等监控数据的唯一数据来源
 *
 * 统一原则：
 *   - 变更日志统一使用 /monitor/changes/page 分页接口
 *     原 /monitor/changes（不分页）已删除，dashboard 通过 getChangesPage({ days: 7, pageSize: 100 }) 获取近期变更
 *   - 仪表盘统计数据统一通过 /monitor/summary 获取
 *   - 趋势、分布、活动等统计接口仅 dashboard 使用
 *
 * 缓存策略：
 *   - 仪表盘 summary 缓存（短时间内不变）
 *   - 变更日志、问题列表不缓存
 */

import { get, post } from '../utils/request'
import { normalizePage } from '../utils/pageResult'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'

// ============ Mock 模式专用辅助函数 ============

function buildMockChanges() {
  var logs = mockData.sourceChangeLogs || []
  var statusMap = { PENDING: 0, CONFIRMED: 1, REJECTED: 2 }
  return logs.map(function(c, idx) {
    var oldVal = '', newVal = ''
    if (c.changeType === 'ADD_COLUMN') { newVal = c.detail || '' }
    else if (c.changeType === 'DROP_COLUMN') { oldVal = c.detail || '' }
    else if (c.changeType === 'MODIFY_COLUMN') {
      var parts = (c.detail || '').split('从')
      if (parts.length === 2) { oldVal = parts[1].split('调整为')[0] || ''; newVal = parts[1].split('调整为')[1] || '' }
      else { newVal = c.detail || '' }
    } else { newVal = c.detail || '' }
    var impactInfo = null
    if (c.changeType === 'MODIFY_COLUMN' || c.changeType === 'DROP_COLUMN') {
      impactInfo = JSON.stringify({
        impactLevel: idx % 3 === 0 ? 'HIGH' : (idx % 3 === 1 ? 'MEDIUM' : 'LOW'),
        affectedTableCount: Math.floor(Math.random() * 5) + 1,
        crossTablespaceCount: Math.floor(Math.random() * 2),
        maxDepth: Math.floor(Math.random() * 3) + 1,
        hasCycle: false,
        suggestion: '建议评估下游依赖表的兼容性影响',
        affectedTables: [
          { tableName: 'FLIGHT_DATA_DAILY', tablespace: 'FLIGHT_DATA', depth: 1 },
          { tableName: 'FLIGHT_SUMMARY', tablespace: 'FLIGHT_DATA', depth: 2 }
        ]
      })
    }
    return {
      id: c.id,
      tableName: c.tableName,
      tablespace: c.tablespace,
      changeType: c.changeType,
      columnName: c.columnName,
      oldValue: oldVal,
      newValue: newVal,
      isConfirmed: statusMap[c.status] !== undefined ? statusMap[c.status] : 0,
      remark: c.status === 'REJECTED' ? '未经审批擅自修改字段' : '',
      changeTime: c.changeTime,
      impactInfo: impactInfo
    }
  })
}

/** 仪表盘 summary 缓存 */
let summaryCache = null
/** summary 缓存时间戳 */
let summaryCacheTime = 0
/** summary 缓存有效期（5 分钟） */
const SUMMARY_CACHE_TTL = 5 * 60 * 1000

export default {
  // -------- 仪表盘统计 --------

  /**
   * 获取仪表盘汇总数据（带 5 分钟缓存）
   * @param {boolean} [force=false] - 是否强制刷新
   * @param {string} [schema] - 表空间名（可选，不传则统计所有业务表空间）
   * @returns {Promise<Object>} 汇总数据
   */
  async getSummary(force = false, schema) {
    const now = Date.now()
    if (summaryCache && !force && (now - summaryCacheTime) < SUMMARY_CACHE_TTL) {
      return summaryCache
    }
    const params = {}
    if (schema) params.schema = schema
    const res = await get('/dashboard/summary', params)
    summaryCache = res.data || {}
    summaryCacheTime = now
    return summaryCache
  },

  // 注：getChangeTrend（/dashboard/change-trend）已于 2026-09-01 移除
  //     变更管理组在 menuConfig 中整组 hidden，仪表盘不再消费变更趋势数据

  /**
   * 获取问题分布数据
   * @returns {Promise<Array<Object>>} 分布数据
   */
  async getIssueDistribution() {
    const res = await get('/dashboard/issue-distribution')
    return res.data || []
  },

  /**
   * 获取最近活动列表
   * @returns {Promise<Array<Object>>} 活动列表
   */
  async getRecentActivities() {
    const res = await get('/dashboard/recent-activities')
    return res.data || []
  },

  /**
   * 一次性加载仪表盘所有数据（并行请求）
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Object>} { summary, issueDistribution, recentActivities }
   */
  async loadDashboardData(force = false) {
    // 各接口独立容错：单个接口失败不影响整体返回，缺失项以空值兜底
    // 避免 Promise.all 中任一接口异常导致整个仪表盘无数据
    const [summary, issueDistribution, recentActivities] = await Promise.all([
      this.getSummary(force).catch(() => null),
      this.getIssueDistribution().catch(() => []),
      this.getRecentActivities().catch(() => [])
    ])
    return {
      summary: summary || {},
      issueDistribution: Array.isArray(issueDistribution) ? issueDistribution : [],
      recentActivities: Array.isArray(recentActivities) ? recentActivities : []
    }
  },

  // -------- 变更日志 --------

  /**
   * 分页查询变更日志
   * @param {Object} params - { tablespace, tableName, status, weekStart, weekEnd, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getChangesPage(params = {}) {
    if (USE_MOCK_DATA) {
      var all = buildMockChanges()
      if (params.tablespace) all = all.filter(function(c) { return c.tablespace === params.tablespace })
      if (params.changeType) all = all.filter(function(c) { return c.changeType === params.changeType })
      if (params.isConfirmed !== undefined && params.isConfirmed !== '') {
        all = all.filter(function(c) { return c.isConfirmed === parseInt(params.isConfirmed, 10) })
      }
      if (params.keyword) {
        var kw = String(params.keyword).toLowerCase()
        all = all.filter(function(c) {
          return (c.tableName && c.tableName.toLowerCase().indexOf(kw) >= 0) ||
            (c.columnName && c.columnName.toLowerCase().indexOf(kw) >= 0)
        })
      }
      if (params.tableName) {
        all = all.filter(function(c) { return c.tableName === params.tableName })
      }
      var pageNum = params.pageNum || 1
      var pageSize = params.pageSize || 20
      var start = (pageNum - 1) * pageSize
      return { data: all.slice(start, start + pageSize), total: all.length }
    }
    const res = await get('/changes/page', params)
    // /changes/page 走 ApiResponse.page：{ success, message, data: [...], total, pageNum, pageSize }
    // 原实现按 data.list 取（该结构不存在）→ 变更日志永远返回空列表。
    return normalizePage(res)
  },

  /**
   * 确认变更
   * @param {string|number} id - 变更 ID
   * @returns {Promise<Object>} 接口响应
   */
  async confirmChange(id) {
    return await post(`/changes/${id}/confirm`)
  },

  /**
   * 对变更标记异议
   * @param {string|number} id - 变更 ID
   * @param {Object} data - { remark }
   * @returns {Promise<Object>} 接口响应
   */
  async rejectChange(id, data) {
    return await post(`/changes/${id}/reject`, data)
  },

  /**
   * 取消异议
   * @param {string|number} id - 变更 ID
   * @returns {Promise<Object>} 接口响应
   */
  async cancelObjection(id) {
    return await post(`/changes/${id}/cancel-objection`)
  },

  /**
   * 批量确认变更
   * @param {Array<string|number>} ids - 变更 ID 数组
   * @returns {Promise<Object>} 接口响应
   */
  async batchConfirmChanges(ids) {
    return await post('/changes/batch-confirm', { ids })
  },

  /**
   * 批量标记异议
   * @param {Array<string|number>} ids - 变更 ID 数组
   * @param {string} remark - 异议备注
   * @returns {Promise<Object>} 接口响应
   */
  async batchRejectChanges(ids, remark) {
    return await post('/changes/batch-reject', { ids, remark })
  },

  // -------- 结构监控规则 --------

  /**
   * 获取结构监控规则列表
   * @returns {Promise<Array<Object>>} 监控规则列表
   */
  async getMonitorRules() {
    if (USE_MOCK_DATA) {
      var issues = mockData.sourceSchemaIssues || []
      var rules = mockData.sourceCheckRules || []
      var typeNameMap = {
        MISSING_FOREIGN_KEY: '外键缺失检查',
        ORPHAN_TABLE: '孤立表检测',
        NAMING_CONVENTION: '命名规范检查',
        TYPE_MISMATCH: '字段类型不匹配',
        MISSING_INDEX: '索引缺失检查'
      }
      var freqMap = ['每日', '每小时', '实时', '每周']
      var issueTypes = ['MISSING_FOREIGN_KEY', 'ORPHAN_TABLE', 'NAMING_CONVENTION', 'TYPE_MISMATCH', 'MISSING_INDEX']
      return issueTypes.map(function(type, idx) {
        var typeIssues = issues.filter(function(i) { return i.issueType === type })
        var matchedRule = rules.find(function(r) { return r.ruleType === type })
        var sampleTables = typeIssues.slice(0, 3).map(function(i) { return i.tableName }).filter(Boolean)
        return {
          id: idx + 1,
          name: (matchedRule && matchedRule.ruleName) || typeNameMap[type] || type,
          tableName: sampleTables.length ? sampleTables.join(',') : (matchedRule && matchedRule.tableFilter) || '全部表',
          monitorType: type,
          checkFrequency: (matchedRule && matchedRule.checkFrequency) || freqMap[idx % 4],
          lastCheckTime: matchedRule && matchedRule.lastRunTime ? matchedRule.lastRunTime : '2026-07-30 08:00:00',
          enabled: matchedRule ? (matchedRule.enabled ? true : false) : (idx !== 3),
          severity: typeIssues.length > 0 ? typeIssues[0].severity : 'MEDIUM',
          issueCount: typeIssues.length,
          openCount: typeIssues.filter(function(i) { return i.status === 'OPEN' }).length
        }
      })
    }
    const res = await get('/changes/monitor-rules')
    return res.data || []
  },

  // -------- 高亮表列表 --------

  /**
   * 获取未配置外键的表列表
   * @param {string} [schema] - 表空间（可选）
   * @returns {Promise<Array<Object>>} 表列表
   */
  async getMissingFkTables(schema) {
    const params = {}
    if (schema) params.schema = schema
    const res = await get('/dashboard/missing-fk-tables', params)
    return res.data || []
  },

  /**
   * 获取孤立表列表
   * @param {string} [schema] - 表空间（可选）
   * @returns {Promise<Array<Object>>} 表列表
   */
  async getOrphanTables(schema) {
    const params = {}
    if (schema) params.schema = schema
    const res = await get('/dashboard/orphan-tables', params)
    return res.data || []
  }
}
