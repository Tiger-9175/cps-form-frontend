/**
 * 字段级血缘数据服务
 *
 * 核心职责：作为字段级血缘构建、上下游查询、影响预测、审批的统一数据来源
 *
 * Mock 模式：USE_MOCK_DATA=true 时，从 mock/data.js 的 sourceRelations + schemaColumnsData 派生字段血缘
 *           与"关联配置"和"表结构浏览"同源
 *
 * 数据来源：
 *   - Layer 1 (FK约束)：从 sourceRelations 中 status=APPROVED 的关系直接派生（relationType=FK, confidence=0.95）
 *   - Layer 2 (命名推断)：从 schemaColumnsData 中按 _ID 后缀字段推断（relationType=IMPLICIT, confidence=0.7）
 *   - Layer 3 (表关系展开)：从 sourceRelations 中 status=APPROVED 的关系展开（relationType=DERIVED, confidence=0.85）
 *     （mock 模式下 Layer 1 和 Layer 3 数据相同，仅 relationType 和 confidence 不同）
 */

import { post, get, put } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'
import { buildAnchorKey } from '../utils/fieldAnchor'
import { fieldAnchorMap } from '@projectPages/avicit/form/dataGovernance/mock/fieldAnchorMockData'

// ============ Mock 模式专用：从 sourceRelations + schemaColumnsData 派生字段血缘 ============

/**
 * 缓存的 mock 字段血缘数据
 * @type {Array<Object>|null}
 */
let mockColumnLineageCache = null

/**
 * 构建字段级血缘数据（三层策略）
 * @returns {Array<Object>} 字段血缘列表
 */
function buildMockColumnLineage() {
  if (mockColumnLineageCache !== null) return mockColumnLineageCache

  const result = []

  // Layer 1: FK 约束解析（从 APPROVED 关系派生）
  const approvedRelations = (mockData.sourceRelations || []).filter(r => r.status === 'APPROVED')
  approvedRelations.forEach(r => {
    result.push({
      childTable: r.childTable,
      childColumn: r.childColumn,
      childTablespace: r.childTablespace,
      parentTable: r.parentTable,
      parentColumn: r.parentColumn,
      parentTablespace: r.parentTablespace,
      relationType: 'FK',
      confidence: 0.95,
      source: 'FK_CONSTRAINT'
    })
  })

  // Layer 2: 命名推断（从 schemaColumnsData 中按 _ID 后缀字段推断）
  const schemaColumns = mockData.schemaColumnsData || {}
  Object.keys(schemaColumns).forEach(tableName => {
    const columns = schemaColumns[tableName] || []
    columns.forEach(col => {
      const colName = col.columnName || ''
      // 匹配 _ID 后缀的字段（但排除已经是 APPROVED 关系中的字段）
      if (colName.endsWith('_ID') && colName.length > 3) {
        const inferredParentTable = colName.substring(0, colName.length - 3)
        // 检查推断的父表是否存在于 schemaColumnsData 中
        if (schemaColumns[inferredParentTable]) {
          // 查找父表的主键
          const parentColumns = schemaColumns[inferredParentTable] || []
          const pkColumn = parentColumns.find(c => c.isPK)
          if (pkColumn) {
            // 避免与 Layer 1 重复
            const exists = result.some(r =>
              r.childTable === tableName && r.childColumn === colName &&
              r.parentTable === inferredParentTable
            )
            if (!exists) {
              result.push({
                childTable: tableName,
                childColumn: colName,
                childTablespace: getTablespaceForTable(tableName),
                parentTable: inferredParentTable,
                parentColumn: pkColumn.columnName,
                parentTablespace: getTablespaceForTable(inferredParentTable),
                relationType: 'IMPLICIT',
                confidence: 0.7,
                source: 'AUTO_PARSE'
              })
            }
          }
        }
      }
    })
  })

  // Layer 3: 表关系展开（mock 模式下与 Layer 1 相同数据，但标记为 DERIVED）
  approvedRelations.forEach(r => {
    result.push({
      childTable: r.childTable,
      childColumn: r.childColumn,
      childTablespace: r.childTablespace,
      parentTable: r.parentTable,
      parentColumn: r.parentColumn,
      parentTablespace: r.parentTablespace,
      relationType: 'DERIVED',
      confidence: 0.85,
      source: 'AUTO_PARSE'
    })
  })

  mockColumnLineageCache = result
  return result
}

/**
 * 根据表名获取表空间
 * @param {string} tableName - 表名
 * @returns {string} 表空间名称
 */
function getTablespaceForTable(tableName) {
  const tree = mockData.schemaTableTree || []
  for (const ts of tree) {
    const children = ts.children || []
    if (children.some(c => c.tableName === tableName)) {
      return ts.key
    }
  }
  return ''
}

/**
 * 根据表名获取字段列表
 * @param {string} tableName - 表名
 * @returns {Array<Object>} 字段列表
 */
function getColumnsForTable(tableName) {
  const schemaColumns = mockData.schemaColumnsData || {}
  return schemaColumns[tableName] || []
}

/**
 * Mock 模式：BFS 遍历构建字段血缘链路
 * @param {string} tableName - 起始表名
 * @param {string} columnName - 起始字段名
 * @param {string} direction - downstream / upstream
 * @param {number} maxDepth - 最大深度
 * @returns {Array<Object>} 字段血缘链路
 */
function mockGetColumnLineage(tableName, columnName, direction, maxDepth) {
  const lineage = buildMockColumnLineage()
  const result = []
  const visited = new Set()
  const queue = [{ table: tableName, column: columnName, depth: 0 }]
  visited.add(tableName + '.' + columnName)

  const isUpstream = direction === 'upstream'

  while (queue.length > 0 && result.length < 200) {
    const cur = queue.shift()
    if (cur.depth >= maxDepth) continue

    // 查找邻居
    const neighbors = lineage.filter(l => {
      if (isUpstream) {
        // 上游：找当前字段的父字段
        return l.childTable === cur.table && l.childColumn === cur.column
      } else {
        // 下游：找当前字段的子字段
        return l.parentTable === cur.table && l.parentColumn === cur.column
      }
    })

    neighbors.forEach(n => {
      const nextTable = isUpstream ? n.parentTable : n.childTable
      const nextColumn = isUpstream ? n.parentColumn : n.childColumn
      const nextTablespace = isUpstream ? n.parentTablespace : n.childTablespace
      const nextKey = nextTable + '.' + nextColumn

      if (visited.has(nextKey)) return
      visited.add(nextKey)

      // 获取字段数据类型
      const cols = getColumnsForTable(nextTable)
      const colInfo = cols.find(c => c.columnName === nextColumn)

      result.push({
        tableName: nextTable,
        columnName: nextColumn,
        tablespace: nextTablespace,
        dataType: colInfo ? colInfo.dataType : '',
        depth: cur.depth + 1,
        relationType: n.relationType,
        confidence: n.confidence,
        anchorKey: buildAnchorKey(nextTable, nextColumn),
        anchorRegistered: !!fieldAnchorMap[buildAnchorKey(nextTable, nextColumn)]
      })

      queue.push({ table: nextTable, column: nextColumn, depth: cur.depth + 1 })
    })
  }

  return result
}

/**
 * Mock 模式：构建字段血缘（返回统计结果）
 * @returns {Object} { fkParsed, namingInferred, expanded }
 */
function mockBuildColumnLineage() {
  const lineage = buildMockColumnLineage()
  const fkParsed = lineage.filter(l => l.relationType === 'FK').length
  const namingInferred = lineage.filter(l => l.relationType === 'IMPLICIT').length
  const expanded = lineage.filter(l => l.relationType === 'DERIVED').length
  return { fkParsed, namingInferred, expanded }
}

/**
 * Mock 模式：预测字段变更影响
 * @param {string} tableName - 源表名
 * @param {string} columnName - 源字段名
 * @param {string} changeType - 变更类型
 * @returns {Object} 影响预测结果
 */
function mockPredictImpact(tableName, columnName, changeType) {
  const downstream = mockGetColumnLineage(tableName, columnName, 'downstream', 5)
  const affectedCount = downstream.length
  const tableSet = new Set(downstream.map(d => d.tableName))
  const affectedTables = tableSet.size
  const maxDepth = downstream.reduce((max, d) => Math.max(max, d.depth || 0), 0)

  // 风险等级判定
  let impactLevel
  if (affectedCount >= 5 || changeType === 'DROP_COLUMN') {
    impactLevel = 'HIGH'
  } else if (affectedCount >= 2) {
    impactLevel = 'MEDIUM'
  } else {
    impactLevel = 'LOW'
  }

  // 生成建议
  let suggestion
  if (changeType === 'DROP_COLUMN') {
    suggestion = `删除字段将直接影响 ${affectedCount} 个下游字段，涉及 ${affectedTables} 张表，建议先迁移下游依赖再执行删除。`
  } else if (changeType === 'RENAME_COLUMN') {
    suggestion = `重命名字段将影响 ${affectedCount} 个下游字段，涉及 ${affectedTables} 张表，建议同步更新所有引用该字段的 ETL 任务、视图和 API。`
  } else {
    suggestion = `类型变更将影响 ${affectedCount} 个下游字段，涉及 ${affectedTables} 张表，最大深度 ${maxDepth}，建议检查下游字段的数据类型兼容性。`
  }

  return {
    impactLevel,
    affectedTables,
    affectedFields: affectedCount,
    maxDepth,
    suggestion,
    affectedList: downstream
  }
}

// ============ Mock 预测审批记录（持久化到内存） ============

/**
 * 内存中的预测审批记录
 * @type {Array<Object>}
 */
let mockPredictionList = []
let mockPredictionId = 1

/**
 * 初始化 mock 预测记录
 */
function initMockPredictions() {
  if (mockPredictionList.length > 0) return
  const now = new Date()
  const ago = (hours) => new Date(now.getTime() - hours * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 19)

  mockPredictionList = [
    {
      id: mockPredictionId++,
      sourceTable: 'FLIGHT_RECORD',
      sourceColumn: 'FLIGHT_NO',
      impactTable: 'QUALITY_INSPECTION',
      impactColumn: 'FLIGHT_NO',
      changeType: 'MODIFY_TYPE',
      impactLevel: 'MEDIUM',
      status: 'PENDING',
      predictTime: ago(48)
    },
    {
      id: mockPredictionId++,
      sourceTable: 'ENGINE_TELEMETRY',
      sourceColumn: 'ENGINE_SN',
      impactTable: 'MAINTENANCE_LOG',
      impactColumn: 'ENGINE_SN',
      changeType: 'DROP_COLUMN',
      impactLevel: 'HIGH',
      status: 'APPROVED',
      predictTime: ago(96)
    },
    {
      id: mockPredictionId++,
      sourceTable: 'MAINTENANCE_LOG',
      sourceColumn: 'LOG_ID',
      impactTable: 'COST_CENTER',
      impactColumn: 'LOG_ID',
      changeType: 'RENAME_COLUMN',
      impactLevel: 'LOW',
      status: 'REJECTED',
      predictTime: ago(120)
    }
  ]
}

/**
 * Mock 模式：获取预测审批记录分页列表
 * @param {number} pageNum - 页码
 * @param {number} pageSize - 每页条数
 * @param {string} status - 状态筛选
 * @returns {Object} { list, total }
 */
function mockGetPredictImpactPage(pageNum, pageSize, status) {
  initMockPredictions()
  let filtered = mockPredictionList
  if (status && status.trim()) {
    filtered = mockPredictionList.filter(p => p.status === status)
  }
  const total = filtered.length
  const offset = (Math.max(pageNum, 1) - 1) * Math.max(pageSize, 1)
  const list = filtered.slice(offset, offset + pageSize)
  return { list, total }
}

/**
 * Mock 模式：审核预测记录
 * @param {number} id - 记录ID
 * @param {string} action - approve / reject
 */
function mockReviewPrediction(id, action) {
  initMockPredictions()
  const record = mockPredictionList.find(p => p.id === id)
  if (record) {
    record.status = action === 'approve' ? 'APPROVED' : 'REJECTED'
  }
}

/**
 * Mock 模式：保存预测记录（doPredict 调用时持久化）
 * @param {Object} prediction - 预测结果
 * @param {string} sourceTable - 源表
 * @param {string} sourceColumn - 源字段
 * @param {string} changeType - 变更类型
 */
function mockSavePredictions(prediction, sourceTable, sourceColumn, changeType) {
  initMockPredictions()
  const now = new Date()
  const predictTime = now.toISOString().replace('T', ' ').substring(0, 19)
  ;(prediction.affectedList || []).forEach(item => {
    mockPredictionList.unshift({
      id: mockPredictionId++,
      sourceTable,
      sourceColumn,
      impactTable: item.tableName,
      impactColumn: item.columnName,
      changeType,
      impactLevel: prediction.impactLevel,
      status: 'PENDING',
      predictTime
    })
  })
}

// ============ 对外 API ============

export default {
  /**
   * 构建字段血缘
   * @returns {Promise<Object>} { fkParsed, namingInferred, expanded }
   */
  async build() {
    if (USE_MOCK_DATA) {
      return mockBuildColumnLineage()
    }
    try {
      const res = await post('/column-lineage/build', {})
      return res.data || {}
    } catch (e) {
      return {}
    }
  },

  /**
   * 查询字段血缘链路
   * @param {string} tableName - 表名
   * @param {string} columnName - 字段名
   * @param {string} direction - downstream / upstream
   * @param {number} [maxDepth=3] - 最大深度
   * @returns {Promise<Array<Object>>} 字段血缘链路
   */
  async getLineage(tableName, columnName, direction, maxDepth = 3) {
    if (USE_MOCK_DATA) {
      return mockGetColumnLineage(tableName, columnName, direction, maxDepth)
    }
    try {
      const url = direction === 'downstream' ? '/column-lineage/downstream' : '/column-lineage/upstream'
      const res = await get(url, { tableName, columnName, maxDepth })
      // 兼容两种返回结构
      if (Array.isArray(res.data)) return res.data
      if (res.data && Array.isArray(res.data.downstream)) {
        return direction === 'downstream' ? res.data.downstream : (res.data.upstream || [])
      }
      return []
    } catch (e) {
      return []
    }
  },

  /**
   * 预测字段变更影响
   * @param {string} tableName - 表名
   * @param {string} columnName - 字段名
   * @param {string} changeType - 变更类型
   * @returns {Promise<Object>} 影响预测结果
   */
  async predictImpact(tableName, columnName, changeType) {
    if (USE_MOCK_DATA) {
      const result = mockPredictImpact(tableName, columnName, changeType)
      // 持久化预测记录
      mockSavePredictions(result, tableName, columnName, changeType)
      return result
    }
    try {
      const res = await post('/column-lineage/predict-impact', { tableName, columnName, changeType })
      return res.data || {}
    } catch (e) {
      return {}
    }
  },

  /**
   * 获取预测审批记录分页列表
   * @param {number} pageNum - 页码
   * @param {number} pageSize - 每页条数
   * @param {string} [status=''] - 状态筛选
   * @returns {Promise<Object>} { list, total }
   */
  async getPredictImpactPage(pageNum, pageSize, status = '') {
    if (USE_MOCK_DATA) {
      return mockGetPredictImpactPage(pageNum, pageSize, status)
    }
    try {
      const params = { pageNum, pageSize }
      if (status) params.status = status
      const res = await get('/column-lineage/predict-impact/page', params)
      return { list: res.data || [], total: res.total || 0 }
    } catch (e) {
      return { list: [], total: 0 }
    }
  },

  /**
   * 审核预测记录
   * @param {string} id - 记录ID（兼容 `{聚合ID}_idx{明细idx}` 明细粒度 与 纯数字聚合ID）
   * @param {string} action - approve / reject
   * @returns {Promise<Object>} { id, status }
   */
  async reviewPrediction(id, action) {
    if (USE_MOCK_DATA) {
      mockReviewPrediction(id, action)
      return { id, status: action === 'approve' ? 'APPROVED' : 'REJECTED' }
    }
    // 注意：不能用 throw-new-catch-swallow 手法吞掉 404，
    // 否则 doReview 会继续弹"已批准"造成"假成功"（历史 bug：id 含 # 被当 URL 锚点截断导致接口不存在）
    const res = await put('/column-lineage/predict-impact/' + id + '/review', { action })
    return res.data || {}
  }
}
