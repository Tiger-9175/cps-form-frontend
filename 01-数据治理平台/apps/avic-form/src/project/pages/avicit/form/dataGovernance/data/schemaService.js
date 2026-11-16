/**
 * 表结构统一数据服务
 *
 * 核心职责：作为表空间、表、字段数据的唯一数据来源
 * 统一约定：本项目中所有 schema 参数均代表表空间 tablespace
 *            （公司内网 Oracle 用 LCQD 账户登录 PLSQL，但项目语义中 schema = tablespace）
 *
 * 缓存策略：
 *   - 表空间列表：全局缓存，应用生命周期内不变
 *   - 全量表列表：全局缓存，可通过 refresh 强制刷新
 *   - 字段列表：按 `${tablespace}::${tableName}` 缓存，支持预加载
 */

import { get, TIMEOUT } from '../utils/request'

// ============ 缓存 ============

/** 表空间列表缓存 */
let tablespacesCache = null

/** 全量表列表缓存（带 tablespace 字段） */
let allTablesCache = null

/** 字段详情缓存：key = `${tablespace}::${tableName}` */
const columnsCache = new Map()

/** 正在加载中的字段请求，防止并发重复请求 */
const columnsLoading = new Map()

/** 批量字段加载中标志（全库一次性加载） */
let columnsBatchLoading = null

/** 全量字段锚点缓存（物理字段身份唯一事实来源） */
let fieldAnchorsCache = null

/** 共享的 /schema/tree 原始数据缓存（getTablespaces / getAllTables / getTableNames 同源共用） */
let treeCache = null

/** /schema/tree 在途请求（并发去重） */
let treePromise = null

// ============ 内部方法 ============

/**
 * 生成字段缓存的 key
 * @param {string} tablespace - 表空间名
 * @param {string} tableName - 表名
 * @returns {string} 缓存 key
 */
function columnsKey(tablespace, tableName) {
  return `${tablespace || ''}::${tableName}`
}

/**
 * GET 请求，失败自动重试 1 次（针对超时/网络抖动等瞬时错误）
 * @param {string} url - 请求地址
 * @param {Object} [params] - query 参数
 * @param {Object} [config] - axios 配置
 * @returns {Promise<Object>} 响应数据
 */
async function getWithRetry(url, params, config) {
  try {
    return await get(url, params, config)
  } catch (e) {
    // 仅重试一次；业务失败（success=false）重试无意义但幂等 GET 重试无害
    return get(url, params, config)
  }
}

/**
 * 获取 /schema/tree 原始数据（带缓存 + 在途去重）
 * getTablespaces / getAllTables / getTableNames 同源共用同一份 tree，
 * 避免三者并发时对同一 /schema/tree 重复发请求。
 * @param {boolean} [force=false] - 是否强制刷新（忽略已缓存结果）
 * @returns {Promise<Array<Object>>} tree 节点数组
 */
async function fetchTree(force = false) {
  if (treeCache && !force) return treeCache
  if (treePromise) return treePromise
  treePromise = getWithRetry('/schema/tree')
    .then(res => {
      treeCache = res.data || []
      return treeCache
    })
    .catch(() => {
      treeCache = []
      return treeCache
    })
    .finally(() => {
      treePromise = null
    })
  return treePromise
}

// ============ 对外 API ============

export default {
  // -------- 表空间 --------

  /**
   * 获取表空间列表（带缓存）
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Array<string>>} 表空间名称数组
   */
  async getTablespaces(force = false) {
    if (tablespacesCache && !force) {
      return tablespacesCache
    }
    try {
      // 后端没有 /tablespaces 端点，从 /tree 提取（共享缓存 + 在途去重，见 fetchTree）
      const tree = await fetchTree(force)
      // tree 结构: [{ name: 'tablespace', children: [{ name: 'table', children: [...] }] }]
      tablespacesCache = tree.map(node => node.name).filter(Boolean)
    } catch (e) {
      tablespacesCache = []
    }
    return tablespacesCache
  },

  // -------- 表列表 --------

  /**
   * 获取所有表（带 tablespace 字段）
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Array<Object>>} 表列表
   */
  async getAllTables(force = false) {
    if (allTablesCache && !force) {
      return allTablesCache
    }
    try {
      const tree = await fetchTree(force)
      const tables = []
      tree.forEach(ts => {
        (ts.children || []).forEach(t => {
          tables.push({ tablespace: ts.name, tableName: t.name, modeled: !!t.modeled })
        })
      })
      allTablesCache = tables
    } catch (e) {
      allTablesCache = []
    }
    return allTablesCache
  },

  /**
   * 按关键词 + 表空间搜索表（远程搜索，后端限制 50 条，不缓存）
   * 后端：GET /schema/search-tables（直查 Oracle 数据字典，避免 /tree 全量本地过滤）
   * @param {string} keyword - 搜索关键词
   * @param {string} [tablespace] - 可选，限定表空间
   * @returns {Promise<Array<Object>>} 匹配的表列表 [{tableName, tablespace}]
   */
  async searchTables(keyword, tablespace) {
    if (!keyword || keyword.length < 1) return []
    try {
      const params = { keyword }
      if (tablespace) params.tablespace = tablespace
      const res = await get('/schema/search-tables', params)
      return res.data || []
    } catch (e) {
      return []
    }
  },

  // -------- 字段列表 --------

  /**
   * 获取指定表的字段详情
   *
   * 约定：schema 参数代表表空间 tablespace
   *
   * @param {string} tableName - 表名
   * @param {string} tablespace - 表空间名（即 schema）
   * @param {boolean} [force=false] - 是否跳过缓存强制刷新
   * @returns {Promise<Array<Object>>} 字段详情列表
   */
  async getColumns(tableName, tablespace, force = false) {
    const key = columnsKey(tablespace, tableName)

    // 命中缓存直接返回
    if (!force && columnsCache.has(key)) {
      return columnsCache.get(key)
    }

    // 防止并发重复请求：如果已有相同请求在进行中，复用 Promise
    if (columnsLoading.has(key)) {
      return columnsLoading.get(key)
    }

    // 后端 /table/{tableName} 支持 tablespace 参数，必须传以避免
    // 同名表分布在多个 owner 时返回混合/错误字段
    const promise = getWithRetry(
      `/schema/table/${encodeURIComponent(tableName)}`,
      { tablespace: tablespace || undefined }
    )
      .then(res => {
        // /table/{tableName} 后端直接返回字段数组（ApiResponse.data 为 List），兼容 { columns: [...] } 包裹形式
        const data = Array.isArray(res.data)
          ? res.data
          : ((res.data && res.data.columns) || [])
        columnsCache.set(key, data)
        return data
      })
      .finally(() => {
        columnsLoading.delete(key)
      })

    columnsLoading.set(key, promise)
    return promise
  },

  /**
   * 批量获取全库字段（按表分组），一次请求替代 N+1 循环调 getColumns。
   * 拉取成功后自动写入 columnsCache，后续 getColumns 直接命中缓存。
   *
   * 后端：GET /schema/columns-batch（复用 getAllColumnsWithTableInfo 批量 SQL，
   *       附带批量 PK/FK 标注：每列 isPK/fkRelations，每表 pkColumn/fkCount）
   * 超时：TIMEOUT.HEAVY(60s)——全库字段可能达数万行
   *
   * @param {string} [tablespace] - 可选，只加载指定表空间
   * @param {boolean} [force=false] - 是否跳过已加载标志强制刷新
   * @returns {Promise<{cache: Map, entries: Object}>}
   *   cache：key = `${tablespace}::${tableName}`，value = 字段数组；
   *   entries：同 key，value = { pkColumn, fkCount } 表级主外键摘要
   */
  async getAllColumnsBatch(tablespace, force = false) {
    if (columnsBatchLoading && !force) {
      return columnsBatchLoading
    }
    columnsBatchLoading = getWithRetry(
      '/schema/columns-batch',
      { tablespace: tablespace || undefined },
      { timeout: TIMEOUT.HEAVY }
    )
      .then(res => {
        const tables = res.data || []
        const entries = {}
        tables.forEach(t => {
          if (!t || !t.tableName) return
          const cols = Array.isArray(t.columns) ? t.columns : []
          const key = columnsKey(t.tablespace, t.tableName)
          columnsCache.set(key, cols)
          // 兼容：无 tablespace 信息的 key 也写一份，防止调用方用空 tablespace 查询落空
          if (t.tablespace && !columnsCache.has(columnsKey('', t.tableName))) {
            columnsCache.set(columnsKey('', t.tableName), cols)
          }
          entries[key] = { pkColumn: t.pkColumn || '', fkCount: t.fkCount || 0 }
          if (t.tablespace && !entries[columnsKey('', t.tableName)]) {
            entries[columnsKey('', t.tableName)] = entries[key]
          }
        })
        return { cache: columnsCache, entries }
      })
      .finally(() => {
        columnsBatchLoading = null
      })
    return columnsBatchLoading
  },

  /**
   * 获取每张表的轻量摘要（主键列/外键数/字段数），不含逐列明细。
   * 用于元数据工作区首屏树节点主外键标记与字段总数统计，
   * 替代 getAllColumnsBatch 的全库字段明细预加载（万表规模下会触发硬上限与长耗时）。
   * @param {string} [tablespace] - 可选，只加载指定表空间
   * @returns {Promise<Array<Object>>} 每项 { tableName, tablespace, pkColumn, fkCount, columnCount }
   */
  async getTableSummaries(tablespace) {
    try {
      const res = await get('/schema/table-summaries', { tablespace: tablespace || undefined }, { timeout: TIMEOUT.HEAVY })
      return res.data || []
    } catch (e) {
      return []
    }
  },

  // -------- 轻量查询（关系配置模块专用） --------

  /**
   * 获取指定表空间下的表名列表（轻量：不加载 PK/FK 信息）
   * @param {string} tablespace - 表空间名
   * @returns {Promise<Array<Object>>} 表名列表 [{tableName, tablespace}]
   */
  async getTableNames(tablespace) {
    try {
      // 后端轻量端点：GET /schema/table-names（直查 ALL_TABLES，不做 PK/FK 关联）
      const res = await get('/schema/table-names', { tablespace })
      return res.data || []
    } catch (e) {
      return []
    }
  },

  /**
   * 获取指定表的字段名列表（轻量：不查约束表，不做 PK/FK 关联）
   * 后端：GET /schema/column-names（ALL_TAB_COLUMNS + ALL_COL_COMMENTS）
   * @param {string} tableName - 表名
   * @param {string} tablespace - 表空间名
   * @returns {Promise<Array<Object>>} 字段列表 [{columnName, dataType, comments}]
   */
  async getColumnNames(tableName, tablespace) {
    try {
      const res = await get('/schema/column-names', { tableName, tablespace })
      const columns = Array.isArray(res.data) ? res.data : []
      return columns.map(c => ({
        columnName: c.columnName || c.name,
        dataType: c.dataType,
        comments: c.comments
      }))
    } catch (e) {
      return []
    }
  },

  // -------- 字段锚点（物理字段身份唯一事实来源） --------

  /**
   * 获取全量字段锚点列表（带缓存）
   * 数据来源：元数据模块 Schema 浏览器（Oracle 数据字典 ALL_TAB_COLUMNS + ALL_COL_COMMENTS），
   * 非前端 mock。锚点键约定：anchorKey = tableName.columnName。
   * @param {boolean} [force=false] - 是否强制刷新
   * @returns {Promise<Array<Object>>} 字段锚点列表
   */
  async getFieldAnchors(force = false) {
    if (fieldAnchorsCache && !force) {
      return fieldAnchorsCache
    }
    try {
      const res = await get('/schema/anchors')
      fieldAnchorsCache = res.data || []
    } catch (e) {
      fieldAnchorsCache = []
    }
    return fieldAnchorsCache
  },
}
