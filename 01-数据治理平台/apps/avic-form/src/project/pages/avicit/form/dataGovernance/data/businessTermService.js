/**
 * 业务术语统一数据服务
 *
 * 核心职责：作为业务术语列表、详情、增删改、审核操作的唯一数据来源
 * 供 TermDictView、ConceptModelDesigner 等模块共享使用
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const API_URL = '/business-term'

export default {
  /**
   * 分页查询术语列表
   * @param {Object} params - { status, keyword, domainId, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(API_URL + '/list', {
      status: params.status || '',
      keyword: params.keyword || '',
      domainId: params.domainId || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 获取术语详情
   * @param {string|number} id - 术语ID
   * @returns {Promise<Object>} 术语详情
   */
  async getDetail(id) {
    const res = await get(API_URL + '/' + id)
    return res.data || {}
  },

  /**
   * 新增术语
   * @param {Object} data - { termCode, termName, definition, domainId, status, applicant }
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    return await post(API_URL, data)
  },

  /**
   * 更新术语
   * @param {string|number} id - 术语ID
   * @param {Object} data - 待更新的业务字段
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    return await put(API_URL + '/' + id, data)
  },

  /**
   * 删除术语
   * @param {string|number} id - 术语ID
   * @returns {Promise<Object>} 接口响应
   */
  async remove(id) {
    return await del(API_URL + '/' + id)
  },

  /**
   * 审核通过术语
   * @param {string|number} id - 术语ID
   * @returns {Promise<Object>} 接口响应
   */
  async approve(id) {
    return await put(API_URL + '/' + id + '/approve')
  },

  /**
   * 驳回术语
   * @param {string|number} id - 术语ID
   * @param {string} reason - 驳回原因
   * @returns {Promise<Object>} 接口响应
   */
  async reject(id, reason) {
    return await put(API_URL + '/' + id + '/reject', { reason })
  }
}
