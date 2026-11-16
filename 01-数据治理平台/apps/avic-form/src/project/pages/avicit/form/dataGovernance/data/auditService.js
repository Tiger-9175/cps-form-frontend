/**
 * 安全审计日志前端数据服务
 *
 * 核心职责：数据访问审计日志的查询、统计与导出
 * 供 AuditLogView 使用
 *
 * 注意：后端端点尚未实现，当前为占位 API 路径
 *
 * @author Data_Governance Team
 * @since 2026-07-24
 */
import { get } from '../utils/request'

export default {
  /**
   * 分页查询审计日志
   * @param {Object} params - { startTime, endTime, operationType, userName, tableName, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  getAuditLogs(params) {
    return get('/audit/logs', params)
  },

  /**
   * 获取审计统计概览
   * @returns {Promise<Object>} 统计数据
   */
  getAuditStats() {
    return get('/audit/stats')
  },

  /**
   * 导出审计日志
   * @param {Object} params - 导出参数（时间范围、筛选条件）
   * @returns {Promise} 导出文件流
   */
  exportAuditLogs(params) {
    return get('/audit/logs/export', params)
  }
}
