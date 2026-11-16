/**
 * 结构监控规则 — 前端数据服务
 *
 * 核心职责：表结构变更监控规则的 CRUD 和执行
 * 后端: ChangeLogController 的 /changes/monitor-rules 端点
 *
 * @author Data_Governance Team
 * @since 2026-07-24
 */

import { get, post, put, del } from '../utils/request'

const API = '/changes/monitor-rules'

export default {
  /**
   * 获取监控规则列表
   * @returns {Promise<Array<Object>>} 规则列表
   */
  async getMonitorRules() {
    const res = await get(API)
    return res.data || []
  },

  /**
   * 新增监控规则
   * @param {Object} data - 规则数据 { tableName, monitorType, threshold, ... }
   * @returns {Promise<Object>} 创建结果
   */
  async createMonitorRule(data) {
    return await post(API, data)
  },

  /**
   * 更新监控规则
   * @param {string|number} id - 规则ID
   * @param {Object} data - 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateMonitorRule(id, data) {
    return await put(`${API}/${id}`, data)
  },

  /**
   * 删除监控规则
   * @param {string|number} id - 规则ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteMonitorRule(id) {
    return await del(`${API}/${id}`)
  },

  /**
   * 执行监控规则
   * @param {string|number} id - 规则ID
   * @returns {Promise<Object>} 执行结果
   */
  async executeMonitorRule(id) {
    return await post(`${API}/${id}/execute`)
  }
}
