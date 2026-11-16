/**
 * 标签字典数据服务
 *
 * 管理三套标签体系字典：
 *   1. 资产分类（/label-dict/asset-category）
 *   2. 安全分级（/label-dict/security，含分类+级别）
 *   3. 数仓分层（/label-dict/layer-type）
 *   4. 统一选项加载（/label-dict/options）
 */

import { get, post, put, del } from '../utils/request'

const BASE = '/label-dict'

export default {
  // ====== 统一选项加载 ======

  /**
   * 获取所有启用的标签选项（一次性返回三套标签）
   * @returns {Promise<Object>} { assetCategories, securityCategories, securityLevels, layerTypes }
   */
  async getOptions() {
    const res = await get(BASE + '/options')
    return res.data || res
  },

  // ====== 资产分类 ======

  async getAssetCategories(enabledOnly) {
    const res = await get(BASE + '/asset-category', { enabledOnly: enabledOnly || false })
    return res.data || []
  },
  async createAssetCategory(data) {
    return await post(BASE + '/asset-category', data)
  },
  async updateAssetCategory(id, data) {
    return await put(BASE + '/asset-category/' + id, data)
  },
  async deleteAssetCategory(id) {
    return await del(BASE + '/asset-category/' + id)
  },

  // ====== 安全分级 ======

  async getSecurity(levelType, enabledOnly) {
    const res = await get(BASE + '/security', { levelType: levelType || '', enabledOnly: enabledOnly || false })
    return res.data || []
  },
  async createSecurity(data) {
    return await post(BASE + '/security', data)
  },
  async updateSecurity(id, data) {
    return await put(BASE + '/security/' + id, data)
  },
  async deleteSecurity(id) {
    return await del(BASE + '/security/' + id)
  },

  // ====== 数仓分层 ======

  async getLayerTypes(enabledOnly) {
    const res = await get(BASE + '/layer-type', { enabledOnly: enabledOnly || false })
    return res.data || []
  },
  async createLayerType(data) {
    return await post(BASE + '/layer-type', data)
  },
  async updateLayerType(id, data) {
    return await put(BASE + '/layer-type/' + id, data)
  },
  async deleteLayerType(id) {
    return await del(BASE + '/layer-type/' + id)
  }
}
