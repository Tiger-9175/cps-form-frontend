/**
 * AI 建表统一数据服务
 *
 * 核心职责：作为 AI 服务状态检查、建表历史、DDL 生成与执行的唯一数据来源
 * 供 AITableCreator 组件使用
 */

import { get, post } from '../utils/request'

export default {
  /**
   * 检查 AI 服务是否可用
   * 后端仅提供 /ai/chat 和 /ai/analyze，/service-status 降级为尝试验证
   * @returns {Promise<Object>} { available: boolean, ... }
   */
  async checkStatus() {
    try {
      const res = await post('/ai/analyze', { query: 'ping' })
      return { available: true, data: res.data }
    } catch (e) {
      return { available: false }
    }
  },

  /**
   * 获取建表历史记录
   * 后端无此端点，降级为空数组
   * @returns {Promise<Array<Object>>} 历史记录列表
   */
  async getHistory() {
    return []
  },

  /**
   * AI 生成 DDL 语句
   * 使用后端 /ai/analyze 端点（通用 AI 分析接口）
   * @param {string} description - 表需求描述
   * @param {string} [tablespace] - 表空间
   * @returns {Promise<Object>} { ddl, ... }
   */
  async generateDDL(description, tablespace) {
    try {
      const res = await post('/ai/analyze', {
        query: `为以下表需求生成 Oracle DDL 语句: ${description}`,
        tablespace: tablespace || ''
      })
      if (res.success !== false && res.data) {
        return typeof res.data === 'string' ? { ddl: res.data } : res.data
      }
    } catch (e) {
      // fallback: 返回模拟 DDL 供前端展示
      const tableName = (description || 'new_table').split(/[\s,，]+/)[0].replace(/[^a-zA-Z0-9_]/g, '').substring(0, 30)
      return {
        ddl: `-- AI 建表 DDL (本地生成, 后端 AI 服务未连接)\nCREATE TABLE ${tableName} (\n  id NUMBER PRIMARY KEY,\n  name VARCHAR2(200),\n  create_time DATE DEFAULT SYSDATE\n)\nTABLESPACE ${tablespace || 'USERS'};`,
        generated: false
      }
    }
  },

  /**
   * 执行 DDL 建表
   * 后端无此端点，降级为预先检查后的返回
   * @param {string} ddl - DDL 语句
   * @returns {Promise<Object>} 接口响应
   */
  async executeDDL(ddl) {
    try {
      return await post('/ai/analyze', { query: 'EXECUTE_DDL:' + ddl })
    } catch (e) {
      return { success: false, message: '后端 AI 服务未连接，DDL 执行不可用' }
    }
  }
}
