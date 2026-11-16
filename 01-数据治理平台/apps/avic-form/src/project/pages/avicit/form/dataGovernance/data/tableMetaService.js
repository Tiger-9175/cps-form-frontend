/**
 * 表元数据统一数据服务（V2.0：添加缓存层）
 *
 * 核心职责：作为表元数据列表、详情、增删改、数据预览的唯一数据来源
 * 供 DataCatalogView、TableMetaManageView、TableDetailView 共享使用
 */

import { get, post, put } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'
import { normalizePage } from '../utils/pageResult'

const API_URL = '/table-meta/'
const STORE = 'tableMeta'
const TTL = 5 * 60 * 1000 // 5分钟TTL

export default {
  /**
   * 分页查询表元数据列表
   * @param {Object} params - { domainId, keyword, pageNum, pageSize, sortField, sortOrder }
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async getList(params = {}) {
    // 分页数据不缓存，每次请求最新
    const res = await get(API_URL + 'list', {
      domainId: params.domainId || '',
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20,
      sortField: params.sortField || '',
      sortOrder: params.sortOrder || ''
    })
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 获取表元数据详情（带缓存）
   * @param {string|number} id - 表元数据ID
   * @returns {Promise<Object>} 表元数据详情
   */
  async getDetail(id) {
    return cacheGet(STORE, 'detail_' + id, async () => {
      const res = await get(API_URL + id)
      return res.data || {}
    }, TTL)
  },

  /**
   * 新增表元数据（自动清除缓存）
   * @param {Object} data - 表元数据
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    const result = await post(API_URL, data)
    invalidateCache(STORE)
    return result
  },

  /**
   * 更新表元数据（自动清除缓存）
   * @param {string|number} id - 表元数据ID
   * @param {Object} data - 表元数据
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    const result = await put(API_URL + id, data)
    invalidateCache(STORE)
    return result
  },

  /**
   * 获取表数据预览（前N行）
   * @param {string|number} tableId - 表ID
   * @param {number} [pageNum=1] - 页码
   * @param {number} [pageSize=100] - 每页行数
   * @returns {Promise<Object>} { rows: [], total: number, pageNum: number, pageSize: number }
   */
  async getPreview(tableId, pageNum = 1, pageSize = 100) {
    const res = await get('/data-preview/' + tableId, { pageNum, pageSize })
    // ApiResponse.page 序列化：{ success, message, data: [...], total, pageNum, pageSize }
    return {
      rows: res.data || [],
      total: res.total || 0,
      pageNum: res.pageNum || pageNum,
      pageSize: res.pageSize || pageSize
    }
  },

  /**
   * 获取表结构信息（列定义）
   * @param {string|number} tableId - 表ID
   * @returns {Promise<Array>} 列定义数组
   */
  async getTableSchema(tableId) {
    const res = await get('/data-preview/schema/' + tableId)
    return res.data || []
  },

  /**
   * 根据 schemaName + tableName 查找表元数据
   * 复用 getList 接口搜索，用于 DataPreviewView 解析表ID
   * @param {string} schemaName - schema名称
   * @param {string} tableName - 表名
   * @returns {Promise<Object|null>} 表元数据对象或 null
   */
  async findBySchemaName(schemaName, tableName) {
    const searchRes = await this.getList({ keyword: tableName, pageSize: 20 })
    const tables = searchRes.data || []
    if (!tables.length) return null
    // 精确匹配：schemaName + tableName
    const exact = tables.find(t =>
      t.tableName === tableName &&
      (!schemaName || (t.schemaName === schemaName || t.owner === schemaName || t.tableSchema === schemaName))
    )
    // 降级：仅匹配 tableName
    const fallback = tables.find(t => t.tableName === tableName)
    return exact || fallback || null
  },

  // ====== V5.0 三套标签体系：标签回写通道 ======

  /**
   * 获取表的所有标签
   * @param {string|number} id - 表元数据ID
   * @returns {Promise<Object>} 标签数据
   */
  async getLabels(id) {
    const res = await get(API_URL + id + '/labels')
    return res.data || {}
  },

  /**
   * 更新表标签（支持部分更新：只传要更新的标签组）
   * 打标接力链统一回写入口：资产目录/安全管理/业务域管理/建模平台 各模块独立调用
   * @param {string|number} id - 表元数据ID
   * @param {Object} labels - 要更新的标签对象（只包含需要更新的字段）
   *   可选字段：assetCategoryCode, assetCategoryName, securityCategory, securityLevel,
   *             domainId, domainPath, layerType
   * @returns {Promise<Object>} 接口响应
   */
  async updateLabels(id, labels) {
    const result = await put(API_URL + id + '/labels', labels)
    invalidateCache(STORE)
    return result
  }
}
