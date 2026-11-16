/**
 * 消息通知统一数据服务
 *
 * 核心职责：作为消息中心列表、已读标记的唯一数据来源
 * 供 MessageCenterView 使用
 */

import { get, put } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const API_URL = '/notification/'

export default {
  /**
   * 获取消息列表（分页）
   * @param {Object} params - { type, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(API_URL, {
      type: params.type || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 标记单条消息已读
   * @param {string|number} id - 消息ID
   * @returns {Promise<Object>} 接口响应
   */
  async markRead(id) {
    return await put(API_URL + id + '/read')
  },

  /**
   * 全部消息标记已读
   * @param {string} [type=''] - 消息类型（可选，按类型全部已读）
   * @returns {Promise<Object>} 接口响应
   */
  async markAllRead(type = '') {
    return await put(API_URL + 'read-all', { type })
  },

  /**
   * 获取未读消息数量
   * @returns {Promise<number>} 未读消息数
   */
  async getUnreadCount() {
    const res = await get('/notification/unread-count')
    if (res.success !== false && res.success !== 0) {
      return (res.data && res.data.count) ? res.data.count : 0
    }
    return 0
  }
}
