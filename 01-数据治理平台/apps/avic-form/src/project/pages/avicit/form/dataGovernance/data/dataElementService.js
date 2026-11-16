/**
 * 数据元统一数据服务
 *
 * 核心职责：作为数据元列表、详情、增删改的唯一数据来源，
 * 对接后端 /data-element* 接口（DataElementController）。
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const API_URL = '/data-element'

export default {
  /**
   * 分页查询数据元列表
   * @param {Object} params - { status, dataType, keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(API_URL + '/list', {
      status: params.status || '',
      dataType: params.dataType || '',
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
   * 获取数据元详情
   * @param {string|number} id - 数据元ID
   * @returns {Promise<Object>} 数据元详情
   */
  async getDetail(id) {
    const res = await get(API_URL + '/' + id)
    return res.data || {}
  },

  /**
   * 新增数据元
   * @param {Object} data - { elementCode, chName, enName, definition, dataType, dataFormat, valueDomain, unit, standardSource, sensitiveLevel, termCode, termName, status }
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    return await post(API_URL, data)
  },

  /**
   * 更新数据元
   * @param {string|number} id - 数据元ID
   * @param {Object} data - 待更新的业务字段
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    return await put(API_URL + '/' + id, data)
  },

  /**
   * 删除数据元
   * @param {string|number} id - 数据元ID
   * @returns {Promise<Object>} 接口响应
   */
  async remove(id) {
    return await del(API_URL + '/' + id)
  }
}
