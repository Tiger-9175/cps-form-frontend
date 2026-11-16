/**
 * Phase-D 数仓分层血缘服务
 *
 * 核心职责：对接 WAREHOUSE_LINEAGE 后端 API，提供：
 * - SQL 脚本血缘解析入库
 * - 表级+列级血缘查询（上游溯源 / 下游影响）
 * - 影响分析 / 溯源分析
 * - 血缘验证标记
 *
 * Mock 模式：USE_MOCK_DATA=true 时，从 mock/data.js 派生数据
 */

// [迁移] 移除未使用的 Node 内置 querystring 依赖（avic 无此包，源码中 qs 从未被使用）
import { get, post, put, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'

// ============ Mock 模式专用 ============

/** @type {Array<Object>|null} */
let mockLineageCache = null

/**
 * 获取 mock 血缘数据（WAVES_WAREHOUSE_LINEAGE 或从 sourceRelations 派生）
 */
function getMockLineage() {
  if (mockLineageCache !== null) return mockLineageCache
  // 优先使用 Phase-D 专用 mock 数据
  if (mockData.warehouseLineageList && mockData.warehouseLineageList.length > 0) {
    mockLineageCache = mockData.warehouseLineageList
  } else {
    // 降级：从 sourceRelations + sourceBusinessMeta 派生
    const relations = (mockData.sourceRelations || []).filter(r => r.status === 'APPROVED')
    const layerMap = {}
    ;(mockData.sourceBusinessMeta || []).forEach(m => {
      if (m.tableName && m.layerType) layerMap[m.tableName] = m.layerType
    })
    mockLineageCache = relations.map((r, i) => ({
      id: i + 1,
      sourceTable: r.parentTable,
      targetTable: r.childTable,
      sourceLayer: layerMap[r.parentTable] || '',
      targetLayer: layerMap[r.childTable] || '',
      relationType: r.relationType || 'MANUAL',
      taskName: null,
      columnMapping: r.parentColumn && r.childColumn
        ? `[{"sourceCol":"${r.parentColumn}","targetCol":"${r.childColumn}"}]`
        : null,
      confidence: r.confidence || 0.90,
      source: r.source || 'MANUAL',
      isVerified: r.status === 'APPROVED' ? 1 : 0,
      createTime: new Date().toISOString()
    }))
  }
  return mockLineageCache
}

// ============ 对外 API ============

export default {
  // ====== 血缘查询 ======

  /**
   * 获取所有有效血缘
   * GET /api/form/warehouse/lineage/all
   */
  async getAllLineage() {
    if (USE_MOCK_DATA) return getMockLineage()
    const res = await get('/warehouse/lineage/all')
    return res.data || []
  },

  /**
   * 按ID查询血缘详情
   * GET /api/form/warehouse/lineage/{id}
   */
  async getLineageById(id) {
    if (USE_MOCK_DATA) return getMockLineage().find(l => l.id === id) || null
    const res = await get(`/warehouse/lineage/${id}`)
    return res.data || null
  },

  /**
   * 查询上游血缘（溯源：该表依赖哪些上游表）
   * GET /api/form/warehouse/lineage/upstream?tableName=xxx
   */
  async getUpstreamLineage(tableName) {
    if (USE_MOCK_DATA) {
      return getMockLineage().filter(l =>
        l.targetTable.toUpperCase() === tableName.toUpperCase() && l.isValid !== 0
      )
    }
    const res = await get(`/warehouse/lineage/upstream?tableName=${encodeURIComponent(tableName)}`)
    return res.data || []
  },

  /**
   * 查询下游血缘（该表被哪些下游表引用）
   * GET /api/form/warehouse/lineage/downstream?tableName=xxx
   */
  async getDownstreamLineage(tableName) {
    if (USE_MOCK_DATA) {
      return getMockLineage().filter(l =>
        l.sourceTable.toUpperCase() === tableName.toUpperCase() && l.isValid !== 0
      )
    }
    const res = await get(`/warehouse/lineage/downstream?tableName=${encodeURIComponent(tableName)}`)
    return res.data || []
  },

  /**
   * 按分层查询血缘
   * GET /api/form/warehouse/lineage/by-layer?layerCode=ODS
   */
  async getLineageByLayer(layerCode) {
    if (USE_MOCK_DATA) {
      return getMockLineage().filter(l =>
        (l.sourceLayer === layerCode || l.targetLayer === layerCode) && l.isValid !== 0
      )
    }
    const res = await get(`/warehouse/lineage/by-layer?layerCode=${encodeURIComponent(layerCode)}`)
    return res.data || []
  },

  /**
   * 按来源类型查询
   * GET /api/form/warehouse/lineage/by-source?source=AUTO_PARSE
   */
  async getLineageBySource(source) {
    if (USE_MOCK_DATA) {
      return getMockLineage().filter(l => l.source === source && l.isValid !== 0)
    }
    const res = await get(`/warehouse/lineage/by-source?source=${encodeURIComponent(source)}`)
    return res.data || []
  },

  // ====== SQL 自动解析 ======

  /**
   * SQL 脚本血缘解析入库
   * POST /api/form/warehouse/lineage/parse
   * @param {string} sql - SQL 脚本
   * @param {string} [taskName] - ETL 任务名称
   * @returns {Promise<Object>} 解析结果 { success, tableLevelParsed, columnLevelParsed, savedCount, summary }
   */
  async parseSqlLineage(sql, taskName) {
    if (USE_MOCK_DATA) {
      return {
        success: true,
        totalStatements: (sql || '').split(';').filter(s => s.trim()).length,
        tableLevelParsed: 2,
        columnLevelParsed: 1,
        savedCount: 3,
        summary: 'Mock 模式：模拟解析成功，3 条血缘已入库'
      }
    }
    const res = await post('/warehouse/lineage/parse', { sql, taskName })
    return res.data || { success: false }
  },

  // ====== 影响分析 & 溯源 ======

  /**
   * 影响分析：查询表变更的下游影响范围
   * GET /api/form/warehouse/lineage/impact/{tableName}?maxDepth=5
   */
  async analyzeImpact(tableName, maxDepth = 5) {
    if (USE_MOCK_DATA) {
      const downstream = getMockLineage().filter(l =>
        l.sourceTable.toUpperCase() === tableName.toUpperCase() && l.isValid !== 0
      )
      return {
        sourceTable: tableName.toUpperCase(),
        affectedCount: downstream.length,
        impactDepth: 1,
        affectedTables: downstream.map(l => ({
          tableName: l.targetTable,
          layer: l.targetLayer || '',
          depth: 1,
          relationType: l.relationType,
          source: l.source
        })),
        summary: `Mock 模式：表 [${tableName.toUpperCase()}] 变更将影响 ${downstream.length} 张下游表`
      }
    }
    const res = await get(`/warehouse/lineage/impact/${encodeURIComponent(tableName)}?maxDepth=${maxDepth}`)
    return res.data || { affectedCount: 0, affectedTables: [] }
  },

  /**
   * 溯源分析：追溯表的数据来源链路
   * GET /api/form/warehouse/lineage/trace/{tableName}?maxDepth=5
   */
  async traceSource(tableName, maxDepth = 5) {
    if (USE_MOCK_DATA) {
      const upstream = getMockLineage().filter(l =>
        l.targetTable.toUpperCase() === tableName.toUpperCase() && l.isValid !== 0
      )
      return upstream.map(l => ({
        tableName: l.sourceTable,
        layer: l.sourceLayer || '',
        depth: 1,
        relationType: l.relationType,
        source: l.source
      }))
    }
    const res = await get(`/warehouse/lineage/trace/${encodeURIComponent(tableName)}?maxDepth=${maxDepth}`)
    return res.data || []
  },

  // ====== 管理操作 ======

  /** 新增血缘 */
  async createLineage(record) {
    if (USE_MOCK_DATA) return { success: true }
    const res = await post('/warehouse/lineage', record)
    return res.data || {}
  },

  /** 更新血缘 */
  async updateLineage(id, record) {
    if (USE_MOCK_DATA) return { success: true }
    const res = await put(`/warehouse/lineage/${id}`, record)
    return res.data || {}
  },

  /** 软删除血缘 */
  async deleteLineage(id) {
    if (USE_MOCK_DATA) return { success: true }
    const res = await del(`/warehouse/lineage/${id}`)
    return res.data || {}
  },

  /** 验证血缘 */
  async verifyLineage(id) {
    if (USE_MOCK_DATA) return { success: true }
    const res = await put(`/warehouse/lineage/${id}/verify`)
    return res.data || {}
  }
}
