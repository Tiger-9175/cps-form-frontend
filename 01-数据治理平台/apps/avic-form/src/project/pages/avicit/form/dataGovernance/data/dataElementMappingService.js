/**
 * 数据元字段映射 + 合规检查数据服务
 *
 * 核心职责：对接后端 /data-element-mapping* 接口（DataElementMappingController），
 * 覆盖数据标准菜单「数据元管理 - 字段映射」与「数据元管理 - 合规检查」。
 */

import { get, post } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const URL = '/data-element-mapping'

export default {
  /**
   * 分页查询字段映射列表
   * @param {Object} params - { elementCode, complianceStatus, keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(URL + '/list', {
      elementCode: params.elementCode || '',
      complianceStatus: params.complianceStatus || '',
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    if (res && res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 查询物理字段列表（来自 Oracle 真实元数据）
   * @returns {Promise<Array>} 字段数组
   */
  async getColumns() {
    const res = await get(URL + '/columns')
    if (res && res.success !== false && res.success !== 0) {
      return res.data || []
    }
    return []
  },

  /**
   * 批量映射：为指定数据元生成物理字段映射
   * @param {string} elementCode - 数据元编码
   * @param {string} elementName - 数据元中文名
   * @returns {Promise<Object>} { success, data: 新增条数, message }
   */
  async batchMap(elementCode, elementName) {
    return await post(URL + '/batch', { elementCode, elementName })
  },

  /**
   * 执行合规检查：回写合规状态并返回统计与明细
   * @returns {Promise<Object>} { stats, results, refTree }
   */
  async runCheck() {
    const res = await post(URL + '/check')
    return (res && res.data) || null
  },

  /**
   * 查询合规检查概览（统计 + 明细 + 引用关系图谱，不回写）
   * @returns {Promise<Object>} { stats, results, refTree }
   */
  async getOverview() {
    const res = await get(URL + '/check/overview')
    return (res && res.data) || null
  }
}
