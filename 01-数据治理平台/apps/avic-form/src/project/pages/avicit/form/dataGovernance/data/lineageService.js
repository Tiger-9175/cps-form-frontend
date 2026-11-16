/**
 * 血缘分析统一数据服务
 *
 * 核心职责：作为血缘追踪（上下游）、路径查询、影响统计的唯一数据来源
 * 供 LineageAnalysisView、lineage.js Store 共享使用
 *
 * Mock 模式：USE_MOCK_DATA=true 时，从 mock/data.js 的 sourceRelations 派生血缘数据
 *           与"关联配置"和"数据流向地图"同源（均基于 APPROVED 关系）
 */

import { get } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
// 静态导入 mock 数据（仅在 mock 模式下使用，tree-shaking 会在生产构建时移除未使用分支）
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'

// ============ Mock 模式专用：从 sourceRelations + warehouseLineageList 派生血缘数据 ============

/**
 * 缓存的 mock 关系数据（首次调用时加载）
 * @type {Array<Object>|null}
 */
let mockRelationsCache = null

/**
 * 缓存的 mock 表→数仓分层 映射（首次调用时从 sourceBusinessMeta 构建）
 * @type {Object|null}
 */
let mockLayerMapCache = null

/**
 * 加载 mock 关系数据（APPROVED 的 sourceRelations + warehouseLineageList）
 * Phase-D：融合 TABLE_RELATION_CONFIG 和 WAREHOUSE_LINEAGE 双数据源
 * @returns {Array<Object>} 融合后的关系列表
 */
function getMockRelations() {
  if (mockRelationsCache !== null) return mockRelationsCache

  const base = (mockData.sourceRelations || [])
    .filter(r => r.status === 'APPROVED')
    .map(r => ({
      ...r,
      _sourceType: r.source || 'MANUAL',
      _taskName: r.taskName || null,
      _columnMappingJson: r.parentColumn && r.childColumn
        ? `[{"sourceCol":"${r.parentColumn}","targetCol":"${r.childColumn}"}]`
        : null
    }))

  // Phase-D: 融合 WAREHOUSE_LINEAGE 自动采集数据
  const warehouseData = (mockData.warehouseLineageList || [])
    .filter(wl => wl.isValid !== 0 && wl.sourceTable && wl.targetTable)
    .map(wl => ({
      id: 'wh_' + wl.id,
      parentTable: wl.sourceTable,
      childTable: wl.targetTable,
      parentColumn: null,
      childColumn: null,
      parentTablespace: '',
      childTablespace: '',
      relationType: wl.relationType || 'ETL',
      confidence: wl.confidence || 0.90,
      status: 'APPROVED',
      isCross: false,
      _sourceType: wl.source || 'AUTO_PARSE',
      _taskName: wl.taskName || null,
      _columnMappingJson: wl.columnMapping || null,
      _sourceLayer: wl.sourceLayer || '',
      _targetLayer: wl.targetLayer || ''
    }))

  // 去重：按 parentTable + childTable 合并（优先保留 sourceRelations 的数据）
  const merged = [...base]
  const baseKeys = new Set(base.map(r => `${r.parentTable}:${r.childTable}`))
  warehouseData.forEach(w => {
    if (!baseKeys.has(`${w.parentTable}:${w.childTable}`)) {
      merged.push(w)
    }
  })

  mockRelationsCache = merged
  return mockRelationsCache
}

/**
 * 构建 mock 表名→数仓分层 映射（从 sourceBusinessMeta 派生）
 * @returns {Object} { tableName: layerType }
 */
function getMockLayerMap() {
  if (mockLayerMapCache !== null) return mockLayerMapCache
  mockLayerMapCache = {}
  ;(mockData.sourceBusinessMeta || []).forEach(m => {
    if (m.tableName && m.layerType) mockLayerMapCache[m.tableName] = m.layerType
  })
  return mockLayerMapCache
}

/**
 * 按表名查询数仓分层（mock 模式）
 * @param {string} tableName - 表名
 * @returns {string} 分层标识（ODS/DWD/DWS/ADS），无记录返回空串
 */
function getMockLayerType(tableName) {
  return getMockLayerMap()[tableName] || ''
}

/**
 * 构建邻接表
 * @param {string} direction - downstream / upstream
 * @returns {Object} 邻接表 { tableName: [{ to, parentColumn, childColumn, parentTablespace, childTablespace }] }
 */
function buildAdjacency(direction) {
  const relations = getMockRelations()
  const adj = {}
  relations.forEach(r => {
    if (direction === 'upstream') {
      if (!adj[r.childTable]) adj[r.childTable] = []
      adj[r.childTable].push({
        to: r.parentTable,
        parentColumn: r.parentColumn,
        childColumn: r.childColumn,
        parentTablespace: r.parentTablespace,
        childTablespace: r.childTablespace,
        _sourceType: r._sourceType,
        _taskName: r._taskName,
        _columnMappingJson: r._columnMappingJson
      })
    } else {
      if (!adj[r.parentTable]) adj[r.parentTable] = []
      adj[r.parentTable].push({
        to: r.childTable,
        parentColumn: r.parentColumn,
        childColumn: r.childColumn,
        parentTablespace: r.parentTablespace,
        childTablespace: r.childTablespace,
        _sourceType: r._sourceType,
        _taskName: r._taskName,
        _columnMappingJson: r._columnMappingJson
      })
    }
  })
  return adj
}

/**
 * Mock 模式：BFS 遍历构建血缘节点列表
 * @param {string} tableName - 起始表名
 * @param {string} direction - downstream / upstream
 * @param {number} maxDepth - 最大深度
 * @param {string} startTablespace - 起始表空间
 * @returns {Array<Object>} 扁平节点列表
 */
function mockFetchLineage(tableName, direction, maxDepth, startTablespace) {
  const adj = buildAdjacency(direction)
  const nodes = []
  const visited = new Set()
  const queue = [{
    table: tableName,
    depth: 0,
    parentTable: null,
    fkColumn: '',
    pkColumn: '',
    tablespace: startTablespace || '',
    isCycle: false
  }]
  while (queue.length > 0 && nodes.length < 200) {
    const cur = queue.shift()
    if (visited.has(cur.table)) {
      // 检测到循环
      nodes.push({
        tableName: cur.table,
        nodeType: 'TABLE',
        depth: cur.depth,
        parentTable: cur.parentTable,
        fkColumn: cur.fkColumn,
        pkColumn: cur.pkColumn,
        tablespace: cur.tablespace,
        isCycle: true,
        layerType: getMockLayerType(cur.table)
      })
      continue
    }
    visited.add(cur.table)
    nodes.push({
      tableName: cur.table,
      nodeType: 'TABLE',
      depth: cur.depth,
      parentTable: cur.parentTable,
      fkColumn: cur.fkColumn,
      pkColumn: cur.pkColumn,
      tablespace: cur.tablespace,
      isCycle: false,
      layerType: getMockLayerType(cur.table)
    })
    if (cur.depth >= maxDepth) continue
    const neighbors = adj[cur.table] || []
    neighbors.forEach(n => {
      if (!visited.has(n.to)) {
        // 下游：fkColumn=子表字段, pkColumn=父表字段
        // upstream 时 n.to 是父表，toTablespace 取 parentTablespace
        const toTablespace = direction === 'upstream' ? n.parentTablespace : n.childTablespace
        queue.push({
          table: n.to,
          depth: cur.depth + 1,
          parentTable: cur.table,
          fkColumn: n.childColumn,
          pkColumn: n.parentColumn,
          tablespace: toTablespace || '',
          isCycle: false,
          _sourceType: n._sourceType || '',
          _taskName: n._taskName || '',
          _columnMappingJson: n._columnMappingJson || null
        })
      }
    })
  }
  return nodes
}

/**
 * Mock 模式：BFS 遍历构建血缘路径列表
 * @param {string} tableName - 起始表名
 * @param {string} direction - downstream / upstream
 * @param {number} maxDepth - 最大深度
 * @returns {Array<Object>} 路径列表
 */
function mockFetchPaths(tableName, direction, maxDepth) {
  const adj = buildAdjacency(direction)
  const paths = []
  const visited = new Set()
  const queue = [{ table: tableName, depth: 0 }]
  visited.add(tableName)
  while (queue.length > 0 && paths.length < 200) {
    const cur = queue.shift()
    if (cur.depth >= maxDepth) continue
    const neighbors = adj[cur.table] || []
    neighbors.forEach(n => {
      paths.push({
        fromTable: cur.table,
        fromColumn: n.parentColumn,
        toTable: n.to,
        toColumn: n.childColumn,
        depth: cur.depth + 1,
        fromTablespace: n.parentTablespace || '',
        toTablespace: n.childTablespace || '',
        isCrossSpace: (n.parentTablespace || '') !== (n.childTablespace || ''),
        isCycle: visited.has(n.to),
        fromLayerType: getMockLayerType(cur.table),
        toLayerType: getMockLayerType(n.to),
        _sourceType: n._sourceType || '',
        _taskName: n._taskName || '',
        _columnMappingJson: n._columnMappingJson || null
      })
      if (!visited.has(n.to)) {
        visited.add(n.to)
        queue.push({ table: n.to, depth: cur.depth + 1 })
      }
    })
  }
  return paths
}

/**
 * Mock 模式：计算血缘影响统计
 * @param {string} tableName - 起始表名
 * @param {string} direction - downstream / upstream
 * @param {number} maxDepth - 最大深度
 * @param {string} startTablespace - 起始表空间
 * @returns {Object} 统计数据
 */
function mockFetchStats(tableName, direction, maxDepth, startTablespace) {
  const nodes = mockFetchLineage(tableName, direction, maxDepth, startTablespace)
  const paths = mockFetchPaths(tableName, direction, maxDepth)
  const tableSet = new Set()
  let maxDepthFound = 0
  let hasCycle = false
  nodes.forEach(n => {
    if (n.tableName !== tableName) tableSet.add(n.tableName)
    if (n.depth > maxDepthFound) maxDepthFound = n.depth
    if (n.isCycle) hasCycle = true
  })
  const crossSpaceCount = new Set(
    paths.filter(p => p.isCrossSpace).map(p => `${p.fromTablespace}::${p.toTablespace}`)
  ).size
  return {
    tableName: tableName,
    affectedTableCount: tableSet.size,
    maxDepth: maxDepthFound,
    crossSpaceCount: crossSpaceCount,
    totalNodes: nodes.length,
    hasCycle: hasCycle
  }
}

// ============ 对外 API ============

export default {
  /**
   * 根据方向获取血缘节点（统一入口）
   * @param {string} tableName - 起始表名
   * @param {string} direction - downstream / upstream / both
   * @param {number} [maxDepth=3] - 最大递归深度
   * @param {string} [startTablespace=''] - 起始表空间（mock 模式用于补充节点表空间信息）
   * @returns {Promise<Array<Object>>} 血缘节点列表
   */
  async getLineage(tableName, direction, maxDepth = 3, startTablespace = '') {
    // Mock 模式：从 sourceRelations 派生血缘数据
    if (USE_MOCK_DATA) {
      return mockFetchLineage(tableName, direction, maxDepth, startTablespace)
    }
    // 生产模式：调用后端 API
    try {
      const res = await get('/lineage/graph', { tableName, direction, maxDepth })
      const data = res.data || {}
      return data.nodes || []
    } catch (e) {
      return []
    }
  },

  /**
   * 获取血缘路径列表
   * @param {string} tableName - 起始表名
   * @param {string} direction - downstream / upstream
   * @param {number} [maxDepth=3] - 最大递归深度
   * @returns {Promise<Array<Object>>} 路径列表
   */
  async getPaths(tableName, direction, maxDepth = 3) {
    // Mock 模式：从 sourceRelations 派生路径
    if (USE_MOCK_DATA) {
      return mockFetchPaths(tableName, direction, maxDepth)
    }
    // 生产模式：调用后端 API（2026-08-31 修复：补传 direction/maxDepth，与后端 /list 参数对齐）
    try {
      const res = await get('/lineage/list', { tableName, direction, maxDepth })
      return res.data || []
    } catch (e) {
      return []
    }
  },

  /**
   * 获取血缘影响统计
   * @param {string} tableName - 起始表名
   * @param {string} direction - downstream / upstream
   * @param {number} [maxDepth=3] - 最大递归深度
   * @param {string} [startTablespace=''] - 起始表空间
   * @returns {Promise<Object>} 统计数据
   */
  async getStats(tableName, direction, maxDepth = 3, startTablespace = '') {
    // Mock 模式：从派生数据计算统计
    if (USE_MOCK_DATA) {
      return mockFetchStats(tableName, direction, maxDepth, startTablespace)
    }
    // 生产模式：调用后端统计接口（2026-08-31 修复：后端新增 /lineage/stats 路由，
    // 暴露已实现的 getLineageStats；此前本方法写死 return {} 导致影响范围统计永远为空）
    try {
      const res = await get('/lineage/stats', { tableName, direction, maxDepth })
      return res.data || {}
    } catch (e) {
      return {}
    }
  }
}
