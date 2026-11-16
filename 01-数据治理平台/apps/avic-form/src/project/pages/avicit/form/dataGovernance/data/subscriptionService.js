/**
 * 订阅统一数据服务
 *
 * 核心职责：作为数据订阅的增删改查、状态切换的唯一数据来源
 * 供 DataCatalogView、TableDetailView、MySubscriptionView 共享使用
 */

import { get, post, del } from '../utils/request'

const API_URL = '/subscription/'

export default {
  /**
   * 获取订阅列表
   * @param {Object} params - { keyword, type, status }
   * @returns {Promise<Array<Object>>} 订阅列表
   */
  async getList(params = {}) {
    const res = await get(API_URL, {
      keyword: params.keyword || '',
      type: params.type || '',
      status: params.status || ''
    })
    return res.data || []
  },

  /**
   * 创建订阅
   * @param {Object} data - { tableId, subscribeTypes, notifyWays }
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    return await post(API_URL, data)
  },

  /**
   * 切换订阅启用/禁用状态
   * @param {string|number} id - 订阅ID
   * @param {string} status - 目标状态
   * @returns {Promise<Object>} 接口响应
   */
  async toggleStatus(id, status) {
    return await post(API_URL + id + '/toggle', { status })
  },

  /**
   * 取消订阅
   * @param {string|number} id - 订阅ID
   * @returns {Promise<Object>} 接口响应
   */
  async cancel(id) {
    return await del(API_URL + id)
  }
}
