/**
 * 资产分类目录树服务（GB/T 47949）
 *
 * 对接后端 /api/form/asset-category 接口，提供三级分类目录树的 CRUD 操作。
 * 供资产目录模块打标使用，打标后通过 tableMetaService.updateLabels 回写元数据。
 */
import { get, post, put, del } from '../utils/request'

const BASE = '/asset-category'

export default {
  /**
   * 获取分类树
   * @param {boolean} [enabledOnly=true] - 是否只返回启用项
   * @returns {Promise<Array>} 树形分类列表
   */
  async getTree(enabledOnly = true) {
    const res = await get(BASE + '/tree', { enabledOnly })
    return res.data || []
  },

  /**
   * 获取扁平列表
   * @param {boolean} [enabledOnly=true] - 是否只返回启用项
   * @returns {Promise<Array>} 扁平分类列表
   */
  async getList(enabledOnly = true) {
    const res = await get(BASE, { enabledOnly })
    return res.data || []
  },

  /**
   * 按ID获取分类
   * @param {number|string} id - 分类ID
   * @returns {Promise<Object>} 分类详情
   */
  async getById(id) {
    const res = await get(BASE + '/' + id)
    return res.data || {}
  },

  /**
   * 按 code 获取分类
   * @param {string} code - 分类编码
   * @returns {Promise<Object>} 分类详情
   */
  async getByCode(code) {
    const res = await get(BASE + '/code/' + code)
    return res.data || {}
  },

  /**
   * 新增分类
   * @param {Object} data - 分类数据
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    return await post(BASE, data)
  },

  /**
   * 更新分类
   * @param {number|string} id - 分类ID
   * @param {Object} data - 分类数据
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    return await put(BASE + '/' + id, data)
  },

  /**
   * 删除分类
   * @param {number|string} id - 分类ID
   * @returns {Promise<Object>} 接口响应
   */
  async remove(id) {
    return await del(BASE + '/' + id)
  }
}
