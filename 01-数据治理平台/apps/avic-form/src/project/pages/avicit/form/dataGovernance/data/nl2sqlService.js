/**
 * NL2SQL 智能查询统一数据服务
 *
 * 核心职责：作为自然语言查询、历史记录、收藏管理的唯一数据来源
 * 供 SmartQueryView、FavoriteQueryView 共享使用
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const API_URL = '/nl2sql/'

export default {
  /**
   * 自然语言提问
   * @param {string} question - 用户问题
   * @returns {Promise<Object>} 查询结果 { question, generatedSql, data, ... }
   */
  async ask(question) {
    const res = await post(API_URL + 'query', { question })
    if (res.success !== false && res.data) {
      return res.data
    }
    throw new Error(res.message || '查询失败')
  },

  /**
   * 获取查询历史记录
   * @param {Object} params - { pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getHistory(params = {}) {
    const res = await get(API_URL + 'history', {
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
   * 获取收藏列表
   * @param {string} [keyword=''] - 搜索关键词
   * @returns {Promise<Array<Object>>} 收藏列表
   */
  async getFavorites(keyword = '') {
    const res = await get(API_URL + 'favorites', { keyword })
    return res.data || []
  },

  /**
   * 更新收藏备注名称
   * @param {string|number} id - 记录ID
   * @param {string} favoriteName - 备注名称
   * @returns {Promise<Object>} 接口响应
   */
  async updateFavoriteName(id, favoriteName) {
    return await put(API_URL + 'favorites/' + id, { favoriteName })
  },

  /**
   * 取消收藏
   * @param {string|number} id - 记录ID
   * @returns {Promise<Object>} 接口响应
   */
  async deleteFavorite(id) {
    return await del(API_URL + 'favorites/' + id)
  }
}
