/**
 * 参考数据统一数据服务
 *
 * 核心职责：作为参考数据码表（码表目录）与码值（码值管理）的唯一数据来源，
 * 对接后端 /reference-dict* 与 /reference-value* 接口（ReferenceDataController）。
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const DICT_URL = '/reference-dict'
const VALUE_URL = '/reference-value'

export default {
  // ==================== 码表 ====================

  /**
   * 分页查询码表列表
   * @param {Object} params - { status, keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getDictList(params = {}) {
    const res = await get(DICT_URL + '/list', {
      status: params.status || '',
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
   * 获取码表详情
   * @param {string|number} id - 码表ID
   * @returns {Promise<Object>} 码表详情
   */
  async getDictDetail(id) {
    const res = await get(DICT_URL + '/' + id)
    return res.data || {}
  },

  /**
   * 新增码表
   * @param {Object} data - { code, name, systemCode, systemName, description, status, enabled, effectiveDate }
   * @returns {Promise<Object>} 接口响应
   */
  async createDict(data) {
    return await post(DICT_URL, data)
  },

  /**
   * 更新码表
   * @param {string|number} id - 码表ID
   * @param {Object} data - 待更新的业务字段
   * @returns {Promise<Object>} 接口响应
   */
  async updateDict(id, data) {
    return await put(DICT_URL + '/' + id, data)
  },

  /**
   * 删除码表（后端会级联删除其下码值）
   * @param {string|number} id - 码表ID
   * @returns {Promise<Object>} 接口响应
   */
  async removeDict(id) {
    return await del(DICT_URL + '/' + id)
  },

  // ==================== 码值 ====================

  /**
   * 查询码表下码值列表（非分页，返回数组）
   * @param {string|number} dictId - 码表ID
   * @returns {Promise<Array>} 码值数组
   */
  async getValueList(dictId) {
    const res = await get(VALUE_URL + '/list', { dictId: dictId })
    if (res && res.success !== false && res.success !== 0) {
      return res.data || []
    }
    return []
  },

  /**
   * 获取码值详情
   * @param {string|number} id - 码值ID
   * @returns {Promise<Object>} 码值详情
   */
  async getValueDetail(id) {
    const res = await get(VALUE_URL + '/' + id)
    return res.data || {}
  },

  /**
   * 新增码值
   * @param {Object} data - { dictId, code, name, enName, description, status, sortOrder, effectiveDate, expireDate }
   * @returns {Promise<Object>} 接口响应
   */
  async createValue(data) {
    return await post(VALUE_URL, data)
  },

  /**
   * 更新码值
   * @param {string|number} id - 码值ID
   * @param {Object} data - 待更新的业务字段
   * @returns {Promise<Object>} 接口响应
   */
  async updateValue(id, data) {
    return await put(VALUE_URL + '/' + id, data)
  },

  /**
   * 删除码值
   * @param {string|number} id - 码值ID
   * @returns {Promise<Object>} 接口响应
   */
  async removeValue(id) {
    return await del(VALUE_URL + '/' + id)
  }
}
