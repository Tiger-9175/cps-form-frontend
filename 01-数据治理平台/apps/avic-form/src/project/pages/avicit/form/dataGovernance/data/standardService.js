/**
 * 数据标准统一数据服务
 *
 * 核心职责：作为标准目录、标准条目、绑定的唯一数据来源
 * 供 StandardCatalog / StandardItemList / StandardImport / StandardBinding 视图使用
 *
 * 缓存策略：
 *   - 目录树缓存（变更频率低，10分钟TTL）
 *   - 标准条目列表不缓存（需要实时性）
 *   - 统计接口不缓存（需要实时性）
 *
 * @since 2026-07-22
 */

import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'

const API_URL = '/standard'
const STORE = 'standard'

// ==================== 标准目录 ====================

export const catalogService = {
  /**
   * 获取目录树（带缓存）
   * GET /api/form/standard-catalog/tree
   */
  async getTree() {
    return cacheGet(STORE, 'catalogTree', async () => {
      const res = await get('/' + 'standard-catalog/tree')
      return res.data || []
    }, 10 * 60 * 1000)
  },

  /**
   * 获取目录列表（扁平）
   * GET /api/form/standard-catalog/list
   */
  async getList(params = {}) {
    const res = await get('/' + 'standard-catalog/list', {
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    return { data: res.data?.list || res.data || [], total: res.data?.total || res.total || 0 }
  },

  /**
   * 获取目录详情
   */
  async getDetail(id) {
    const res = await get('/' + 'standard-catalog/' + id)
    return res.data || {}
  },

  /**
   * 新增目录（自动清除缓存）
   */
  async create(data) {
    const result = await post('/' + 'standard-catalog', data)
    invalidateCache(STORE)
    return result
  },

  /**
   * 更新目录（自动清除缓存）
   */
  async update(id, data) {
    const result = await put('/' + 'standard-catalog/' + id, data)
    invalidateCache(STORE)
    return result
  },

  /**
   * 删除目录（自动清除缓存）
   */
  async delete(id) {
    const result = await del('/' + 'standard-catalog/' + id)
    invalidateCache(STORE)
    return result
  }
}

// ==================== 标准条目 ====================

export const itemService = {
  /**
   * 分页查询标准条目
   * GET /api/form/standard-item/list
   */
  async getList(params = {}) {
    const res = await get('/' + 'standard-item/list', {
      keyword: params.keyword || '',
      catalogId: params.catalogId || null,
      standardType: params.standardType || '',
      severity: params.severity || '',
      status: params.status || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    return { data: res.data?.list || res.data || [], total: res.data?.total || res.total || 0 }
  },

  /**
   * 获取条目详情
   */
  async getDetail(id) {
    const res = await get('/' + 'standard-item/' + id)
    return res.data || {}
  },

  /**
   * 新增标准条目
   */
  async create(data) {
    return await post('/' + 'standard-item', data)
  },

  /**
   * 更新标准条目
   */
  async update(id, data) {
    return await put('/' + 'standard-item/' + id, data)
  },

  /**
   * 更新状态
   */
  async updateStatus(id, status) {
    return await put('/' + 'standard-item/' + id + '/status', { status })
  },

  /**
   * 删除标准条目
   */
  async delete(id) {
    return await del('/' + 'standard-item/' + id)
  },

  /**
   * 按类型统计
   */
  async countByType() {
    const res = await get('/' + 'standard-item/stats/type')
    return res.data || []
  },

  /**
   * 按严重程度统计
   */
  async countBySeverity() {
    const res = await get('/' + 'standard-item/stats/severity')
    return res.data || []
  }
}

// ==================== 标准绑定 ====================

export const bindingService = {
  /**
   * 查询标准条目的绑定列表
   */
  async getByItemId(itemId) {
    const res = await get('/' + 'standard-binding/item/' + itemId)
    return res.data || []
  },

  /**
   * 分页查询
   */
  async getList(params = {}) {
    const res = await get('/' + 'standard-binding/list', {
      itemId: params.itemId || null,
      catalogId: params.catalogId || null,
      tableName: params.tableName || '',
      isCompliant: params.isCompliant !== undefined ? params.isCompliant : null,
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    return { data: res.data?.list || res.data || [], total: res.data?.total || res.total || 0 }
  },

  /**
   * 绑定标准→表/列
   */
  async bind(data) {
    return await post('/' + 'standard-binding/bind', data)
  },

  /**
   * 批量绑定
   */
  async batchBind(bindList) {
    return await post('/' + 'standard-binding/batch-bind', bindList)
  },

  /**
   * 更新合规状态
   */
  async updateCompliant(id, isCompliant, checkResult) {
    return await put('/' + 'standard-binding/' + id + '/compliant', { isCompliant, checkResult })
  },

  /**
   * 删除绑定
   */
  async delete(id) {
    return await del('/' + 'standard-binding/' + id)
  },

  /**
   * 合规统计
   */
  async complianceStats() {
    const res = await get('/' + 'standard-binding/stats/compliance')
    return res.data || []
  },

  /**
   * 按目录统计合规
   */
  async complianceStatsByCatalog(catalogId) {
    const res = await get('/' + 'standard-binding/stats/compliance/catalog/' + catalogId)
    return res.data || []
  },

  /**
   * [锚点联动] 按锚点（表名+列名+表空间）反向查询已绑定的数据标准
   * GET /api/form/standard-binding/by-anchor
   */
  async getStandardsByAnchor(tableName, columnName, tablespaceName) {
    const res = await get('/' + 'standard-binding/by-anchor', {
      tableName: tableName || '',
      columnName: columnName || '',
      tablespaceName: tablespaceName || ''
    })
    return res.data || []
  }
}

// ==================== 文档附件 ====================

export const attachmentService = {
  /**
   * 分页查询附件列表
   */
  async getList(params = {}) {
    const res = await get('/' + 'standard-attachment/list', {
      keyword: params.keyword || '',
      parseStatus: params.parseStatus || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 20
    })
    return { data: res.data?.list || res.data || [], total: res.data?.total || res.total || 0 }
  },

  /**
   * 获取附件详情
   */
  async getDetail(id) {
    const res = await get('/' + 'standard-attachment/' + id)
    return res.data || {}
  },

  /**
   * 上传文档
   */
  async upload(file) {
    const formData = new FormData()
    formData.append('file', file)
    const token = localStorage.getItem('token') || ''
    return await post('/standard-attachment/upload', formData, {
      headers: { 'Authorization': token ? 'Bearer ' + token : '' }
    })
  },

  /**
   * 更新解析结果
   */
  async updateParseResult(id, parseStatus, parseResult) {
    return await put('/' + 'standard-attachment/' + id + '/parse-result', { parseStatus, parseResult })
  },

  /**
   * 删除附件
   */
  async delete(id) {
    return await del('/' + 'standard-attachment/' + id)
  }
}

// ==================== 统一命名空间 ====================

/**
 * STANDARD 命名空间 —— 供 StandardImport / StandardBinding / StandardDashboard 视图使用
 * 整合目录、条目、绑定、附件、检查、仪表盘所有 API
 */
export const STANDARD = {
  // --- 标准目录 ---
  listCatalogs: catalogService.getList,
  getCatalogTree: catalogService.getTree,
  createCatalog: catalogService.create,
  updateCatalog: catalogService.update,
  deleteCatalog: catalogService.delete,

  // --- 标准条目 ---
  listItems: itemService.getList,
  getItemDetail: itemService.getDetail,
  createItem: itemService.create,
  updateItem: itemService.update,
  deleteItem: itemService.delete,

  // --- 文档上传 & AI 解析 (I4) ---
  uploadAttachment: async (formData) => {
    const token = localStorage.getItem('token') || ''
    return await post('/standard-attachment/upload', formData, {
      headers: { 'Authorization': token ? 'Bearer ' + token : '' }
    })
  },

  /**
   * 获取附件详情（用于轮询解析结果）
   * GET /api/form/standard-attachment/{id}
   */
  getAttachmentDetail: attachmentService.getDetail,

  /**
   * AI 解析文档
   * POST /api/form/standard-attachment/{id}/parse
   */
  parseDocument: async (attachId) => {
    return await post('/standard-attachment/' + attachId + '/parse')
  },

  /**
   * 批量导入标准条目
   * POST /api/form/standard-item/batch-import
   */
  batchImportItems: async (payload) => {
    return await post('/standard-item/batch-import', payload)
  },

  // --- 标准绑定 (I5) ---
  listBindings: bindingService.getList,
  createBinding: bindingService.bind,
  batchBind: bindingService.batchBind,
  deleteBinding: bindingService.delete,
  getStandardsByAnchor: bindingService.getStandardsByAnchor,

  /**
   * 获取表列表（带列的绑定信息）
   * GET /api/form/tables/list?catalogId=xx
   *
   * 注意：后端 SQL 带 ROWNUM<=50 截断，最多 50 张表。
   * 「标准应用 → 按表管理」请改用 listTablesPage（筛选 + 分页，覆盖全部表）。
   */
  listTables: async (catalogId) => {
    const res = await get('/tables/list', { catalogId: catalogId || null })
    return { data: res.data?.list || res.data || [] }
  },

  /**
   * 按表空间 / 关键字筛选 + 分页获取表列表（带列的绑定信息）—— 2026-09-12 新增
   * GET /api/form/tables/page?catalogId=&tablespace=&keyword=&pageNum=&pageSize=
   */
  listTablesPage: async (params = {}) => {
    const res = await get('/tables/page', {
      catalogId: params.catalogId || null,
      tablespace: params.tablespace || '',
      keyword: params.keyword || '',
      pageNum: params.pageNum || 1,
      pageSize: params.pageSize || 10,
      // 默认不返回列信息：后端 withColumns=true 会对每张表逐表查列（N+1，实测 ~0.07s/表，内网更慢）。
      // 需要列信息的调用方（如「按表管理」）必须显式传 withColumns: true。
      withColumns: params.withColumns === true
    })
    const d = res.data || {}
    return { data: d.list || [], total: d.total || 0 }
  },

  /**
   * 查询单张表的全量列（含绑定状态）—— 2026-09-12 新增
   * GET /api/form/tables/columns?tablespace=&tableName=
   */
  listTableColumns: async (tablespace, tableName) => {
    const res = await get('/tables/columns', {
      tablespace: tablespace || '',
      tableName: tableName || ''
    })
    return { data: res.data || [] }
  },

  /**
   * 治理边界内的表空间清单 —— 2026-09-12 新增
   * GET /api/form/tables/tablespaces
   */
  listTablespaces: async () => {
    const res = await get('/tables/tablespaces')
    return { data: res.data || [] }
  },

  /**
   * 一次性取某目录下全部标准条目（避免后端默认 pageSize=20 造成静默截断）
   * 2026-09-12 新增
   */
  listAllItems: async (catalogId) => {
    const res = await get('/standard-item/list', {
      catalogId: catalogId || null,
      pageNum: 1,
      pageSize: 2000
    })
    return { data: res.data?.list || res.data || [] }
  },

  // --- 落标检查 (I6) ---
  /**
   * 单条绑定检查
   * POST /api/form/standard-check/binding/{id}
   */
  checkBinding: async (id) => {
    return await post('/standard-check/binding/' + id)
  },

  /**
   * 全量落标检查
   * POST /api/form/standard-check/all
   */
  checkAll: async () => {
    return await post('/standard-check/all')
  },

  /**
   * 按条目检查
   * POST /api/form/standard-check/item/{itemId}
   */
  checkByItemId: async (itemId) => {
    return await post('/standard-check/item/' + itemId)
  },

  // --- 仪表盘 (I7) ---
  /**
   * GET /api/form/standard-dashboard/summary
   */
  getDashboardSummary: async () => {
    const res = await get('/standard-dashboard/summary')
    return { data: res.data || {} }
  },

  /**
   * GET /api/form/standard-dashboard/charts
   */
  getDashboardCharts: async () => {
    const res = await get('/standard-dashboard/charts')
    return { data: res.data || {} }
  },

  /**
   * GET /api/form/standard-dashboard/activities
   */
  getDashboardActivities: async () => {
    const res = await get('/standard-dashboard/activities')
    return { data: res.data || [] }
  }
}

export default {
  catalog: catalogService,
  item: itemService,
  binding: bindingService,
  attachment: attachmentService,
  STANDARD
}
