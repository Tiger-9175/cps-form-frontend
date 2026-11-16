/**
 * 血缘递归辅助函数（V2.0 优化版）
 * 前端血缘树结构构建与路径格式化
 */

/**
 * 将扁平的递归结果转为树结构（LineageTreeNode）
 * V2.0：使用 Set 追踪已添加的子节点，消除 O(n²) 的 .some() 检查
 * @param {Array} nodes - 递归查询返回的扁平节点列表
 * @param {string} startTable - 起始表名
 * @returns {Array} 树结构数据（a-tree 格式）
 */
export function buildLineageTreeFromNodes(nodes, startTable) {
  if (!nodes || nodes.length === 0) return []

  // 按 depth 分组
  const depthMap = {}
  nodes.forEach(n => {
    const depth = n.depth || 0
    if (!depthMap[depth]) depthMap[depth] = []
    depthMap[depth].push(n)
  })

  // 计算最大深度（一次遍历）
  let maxDepth = 0
  for (const n of nodes) {
    if (n.depth > maxDepth) maxDepth = n.depth
  }

  // 创建根节点
  const rootLayerType = nodes.length > 0 ? (nodes.find(n => n.tableName === startTable && n.depth === 0) || {}).layerType || '' : ''
  const rootNode = {
    title: `${startTable}(0)`,
    key: `${startTable}-0`,
    tableName: startTable,
    depth: 0,
    children: [],
    isLeaf: false,
    isCycle: false,
    layerType: rootLayerType
  }

  const nodeByKey = {}
  nodeByKey[startTable + '-0'] = rootNode

  // 遍历所有节点创建树节点
  for (const n of nodes) {
    const key = `${n.tableName}-${n.depth}`
    nodeByKey[key] = {
      title: `${n.tableName}(${n.depth}) — ${n.fkColumn || ''} → ${n.pkColumn || ''}`,
      key,
      tableName: n.tableName,
      depth: n.depth,
      fkColumn: n.fkColumn || '',
      pkColumn: n.pkColumn || '',
      tablespace: n.tablespace || '',
      isCycle: n.isCycle || false,
      layerType: n.layerType || '',
      children: [],
      isLeaf: (n.depth || 0) >= maxDepth || n.isCycle
    }
  }

  // V2.0：使用 Set 追踪已添加的子节点 key，消除 .some() 的 O(n²) 开销
  const childrenAdded = new Map()

  // 将子节点链接到父节点
  for (const n of nodes) {
    if (n.depth > 0 && n.parentTable) {
      const parentKey = `${n.parentTable}-${n.depth - 1}`
      const currentKey = `${n.tableName}-${n.depth}`
      if (nodeByKey[parentKey] && nodeByKey[currentKey]) {
        const added = childrenAdded.get(parentKey)
        if (!added) {
          childrenAdded.set(parentKey, new Set([currentKey]))
          nodeByKey[parentKey].children.push(nodeByKey[currentKey])
        } else if (!added.has(currentKey)) {
          added.add(currentKey)
          nodeByKey[parentKey].children.push(nodeByKey[currentKey])
        }
      }
    }
  }

  // depth=1 的节点作为根节点直接子节点
  const rootAdded = new Set()
  if (depthMap[1]) {
    for (const n of depthMap[1]) {
      const key = `${n.tableName}-${n.depth}`
      if (nodeByKey[key] && !rootAdded.has(key)) {
        rootAdded.add(key)
        rootNode.children.push(nodeByKey[key])
      }
    }
  }

  return [rootNode]
}

/**
 * 路径列表格式化
 * @param {Array} paths - 路径数据列表
 * @returns {Array} 格式化后的路径列表（用于 vxe-table 显示）
 */
export function flattenLineagePaths(paths) {
  if (!paths || paths.length === 0) return []

  // 格式化每条路径，添加序号和计算属性
  return paths.map((p, idx) => {
    return {
      id: idx + 1,
      // 源表名
      fromTable: p.fromTable || '',
      // 源列名
      fromColumn: p.fromColumn || '',
      // 目标表名
      toTable: p.toTable || '',
      // 目标列名
      toColumn: p.toColumn || '',
      // 深度层级
      depth: p.depth || 0,
      // 源表空间
      fromTablespace: p.fromTablespace || '',
      // 目标表空间
      toTablespace: p.toTablespace || '',
      // 是否跨表空间
      isCrossSpace: (p.fromTablespace || '') !== (p.toTablespace || ''),
      // 是否循环依赖
      isCycle: p.isCycle || false,
      // 源表数仓分层（ODS/DWD/DWS/ADS）
      fromLayerType: p.fromLayerType || '',
      // 目标表数仓分层
      toLayerType: p.toLayerType || ''
    }
  })
}
