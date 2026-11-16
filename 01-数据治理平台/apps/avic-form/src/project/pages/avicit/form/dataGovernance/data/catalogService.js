/**
 * 数据资产目录统一数据服务（V3.2.0）
 *
 * 核心职责：提供资产目录特有的聚合查询能力
 * - 热门排行、统计概览、标签云 → /api/form/catalog/*
 * - 收藏管理 → /api/form/catalog/favorite/*
 * - 访问记录 → /api/form/catalog/record-access
 *
 * 注意：搜索(list)、详情(detail) 复用 tableMetaService，不在此重复定义
 */
import { get, post, del } from '../utils/request'

const FAVORITE_URL = '/catalog/favorite/'
const CATALOG_URL = '/catalog/'

export default {
  // ========== 收藏管理 ==========

  /**
   * 检查表是否已收藏
   * @param {string} userName - 用户名
   * @param {string} tableName - 表名
   */
  async checkFavorited(userName, tableName) {
    const res = await get(FAVORITE_URL + 'check/' + tableName, {
      userName: userName
    })
    return res || { favorited: false }
  },

  /**
   * 收藏表（幂等）
   * @param {string} userName - 用户名
   * @param {string} tableName - 表名
   */
  async addFavorite(userName, tableName) {
    return await post(FAVORITE_URL + tableName + '?userName=' + encodeURIComponent(userName))
  },

  /**
   * 取消收藏
   * @param {string} userName - 用户名
   * @param {string} tableName - 表名
   */
  async removeFavorite(userName, tableName) {
    return await del(FAVORITE_URL + tableName + '?userName=' + encodeURIComponent(userName))
  },

  /**
   * 获取我的收藏列表
   * @param {string} userName - 用户名
   */
  async getMyFavorites(userName) {
    const res = await get(FAVORITE_URL + 'list', { userName: userName })
    return res || []
  },

  // ========== 聚合查询 ==========

  /**
   * 获取热门表 TOP N
   * @param {number} limit - 返回条数
   */
  async getPopular(limit = 20) {
    const res = await get(CATALOG_URL + 'popular', { limit: limit })
    return res || []
  },

  /**
   * 获取资产统计概览
   */
  async getStats() {
    const res = await get(CATALOG_URL + 'stats')
    return res || {}
  },

  /**
   * 获取标签云
   */
  async getTags() {
    const res = await get(CATALOG_URL + 'tags')
    return res || []
  },

  // ========== 访问记录 ==========

  /**
   * 记录一次访问行为（异步，不影响主流程）
   * @param {string} tableName - 表名
   * @param {string} userName - 操作用户名
   * @param {string} accessType - 访问类型：VIEW/PREVIEW
   */
  async recordAccess(tableName, userName, accessType) {
    try {
      await post(CATALOG_URL + 'record-access', null, {
        params: {
          tableName: tableName,
          userName: userName,
          accessType: accessType || 'VIEW'
        }
      })
    } catch (e) {
      // 访问统计失败不影响主流程
    }
  },

  // ========== 全局搜索（接口复用原则） ==========

  /**
   * 全局搜索表元数据
   * 复用 tableMetaService.getList，按关键词匹配表名/注释，保持数据架构统一
   * @param {Object} params - { keyword, pageNum, pageSize }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async searchTables(params = {}) {
    // 动态导入避免循环依赖
    const mod = await import('./tableMetaService')
    const tableMetaService = mod.default
    return tableMetaService.getList({
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 50
    })
  }
}
