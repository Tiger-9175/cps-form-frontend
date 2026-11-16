/**
 * 参考数据码值映射数据服务
 *
 * 核心职责：对接后端 /reference-mapping* 接口（ReferenceMappingController），
 * 覆盖数据标准菜单「参考数据管理 - 码值映射」。
 */

import { get, post, put, del } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const URL = '/reference-mapping'

export default {
  /**
   * 分页查询码值映射列表
   * @param {Object} params - { sourceSystem, targetSystem, keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    const res = await get(URL + '/list', {
      sourceSystem: params.sourceSystem || '',
      targetSystem: params.targetSystem || '',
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
   * 查询源/目标系统选项
   * @returns {Promise<Object>} { sourceSystems: [], targetSystems: [] }
   */
  async getSystems() {
    const res = await get(URL + '/systems')
    if (res && res.success !== false && res.success !== 0) {
      return {
        sourceSystems: (res.data && res.data.sourceSystems) || [],
        targetSystems: (res.data && res.data.targetSystems) || []
      }
    }
    return { sourceSystems: [], targetSystems: [] }
  },

  /**
   * 新增码值映射
   * @param {Object} data - { sourceSystem, sourceCode, sourceName, targetSystem, targetCode, targetName }
   * @returns {Promise<Object>} 接口响应
   */
  async add(data) {
    return await post(URL, data)
  },

  /**
   * 更新码值映射
   * @param {string|number} id - 映射ID
   * @param {Object} data - 待更新的业务字段
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    return await put(URL + '/' + id, data)
  },

  /**
   * 删除码值映射
   * @param {string|number} id - 映射ID
   * @returns {Promise<Object>} 接口响应
   */
  async remove(id) {
    return await del(URL + '/' + id)
  }
}
