/**
 * 安全风险概览前端数据服务
 *
 * 核心职责：数据安全风险总览、趋势、详情查询
 * 供 RiskOverviewView 使用
 *
 * @author Data_Governance Team
 * @since 2026-07-24
 */
import { get, put, post } from '../utils/request'

export default {
  /**
   * 获取安全风险总览
   * @returns {Promise<Object>} { highRisk, mediumRisk, lowRisk, riskList }
   */
  getRiskOverview() {
    return get('/security/risk-overview')
  },

  /**
   * 获取风险趋势数据
   * @param {Object} params - { startDate, endDate }
   * @returns {Promise<Array<Object>>} 趋势数据
   */
  getRiskTrend(params) {
    return get('/security/risk-trend', params)
  },

  /**
   * 获取风险详情
   * @param {string|number} id - 风险记录ID
   * @returns {Promise<Object>} 风险详情
   */
  getRiskDetail(id) {
    return get(`/security/risk-detail/${id}`)
  },

  /**
   * 处理风险：将状态更新为 IN_PROGRESS
   * @param {string|number} id - 风险记录ID
   * @param {string} handler - 处理人
   * @returns {Promise<Object>} 操作结果
   */
  handleRisk(id, handler) {
    return put(`/security/risk-handle/${id}`, { handler: handler || '当前用户' })
  },

  /**
   * 解决风险：将状态更新为 RESOLVED
   * @param {string|number} id - 风险记录ID
   * @param {string} handler - 处理人
   * @returns {Promise<Object>} 操作结果
   */
  resolveRisk(id, handler) {
    return put(`/security/risk-resolve/${id}`, { handler: handler || '当前用户' })
  },

  /**
   * 手动触发从分类扫描结果同步风险
   * @returns {Promise<Object>} 同步结果，包含 syncedCount
   */
  syncRisks() {
    return post('/security/sync-risks', {})
  }
}
