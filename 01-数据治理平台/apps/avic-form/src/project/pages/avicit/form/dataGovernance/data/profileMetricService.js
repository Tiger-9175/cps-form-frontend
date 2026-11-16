/**
 * 画像指标统一数据服务
 *
 * 核心职责：作为画像指标列表、增删改、状态切换的唯一数据来源
 * 供 ProfileMetricView 使用
 */

import { get, post, put, del } from '../utils/request'

const API_URL = '/profile-metrics/'

export default {
  /**
   * 分页查询画像指标列表
   * @param {Object} params - { metricType, dataType, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(API_URL + 'list', {
      metricType: params.metricType || '',
      dataType: params.dataType || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    if (res.success !== false && res.success !== 0) {
      const list = (res.data || []).map(item => ({
        ...item,
        status: item.status != null ? item.status : item.enabled,
        description: item.description != null ? item.description : item.metricDesc
      }))
      return { data: list, total: res.total || list.length }
    }
    return { data: [], total: 0 }
  },

  /**
   * 新增画像指标
   * @param {Object} data - 指标数据
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    return await post(API_URL, data)
  },

  /**
   * 更新画像指标
   * @param {string|number} id - 指标ID
   * @param {Object} data - 指标数据
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    return await put(API_URL + id, data)
  },

  /**
   * 删除画像指标
   * @param {string|number} id - 指标ID
   * @returns {Promise<Object>} 接口响应
   */
  async delete(id) {
    return await del(API_URL + id)
  },

  /**
   * 更新指标启用/禁用状态
   * @param {string|number} id - 指标ID
   * @param {string} status - 目标状态
   * @returns {Promise<Object>} 接口响应
   */
  async updateStatus(id, status) {
    return await put(API_URL + id + '/status', { status })
  }
}
