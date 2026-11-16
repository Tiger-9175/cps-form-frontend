/**
 * ECharts graph 配置工厂
 * 用于数据流向地图的力导向布局图
 * 提供图配置构建、节点/边样式生成、深克隆等工具函数
 */
import CHART_COLORS from './chart-colors'

/**
 * HTML 字符串转义函数，防止 XSS 攻击
 * @param {string} str - 待转义的字符串
 * @returns {string} 转义后的安全字符串
 */
function escapeHtml(str) {
  if (!str) return ''
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * 表空间颜色映射配置
 * 同表空间的节点使用相同颜色，不同表空间使用明显不同的色系
 * 与 status-visual.js 中的 TABLESPACE_COLORS 保持语义一致
 */
const TABLESPACE_COLORS = {
  USERS: CHART_COLORS.primary,
  SYSTEM: CHART_COLORS.danger,
  AVIATION_DATA: CHART_COLORS.success,
  AVIATION_CONFIG: CHART_COLORS.warning,
  AUDIT_LOG: CHART_COLORS.purple,
  LCQD: '#EC4899',
  DATAGOV: CHART_COLORS.cyan,
  CPS_HR: '#F97316',
  CPS_FINANCE: '#6366F1',
  CPS_LOGISTICS: '#84CC16',
  // 与 SchemaBrowser / RelationConfigPanel 共享的表空间（mock 数据实际使用）
  // 每个表空间使用完全不同的色系，确保视觉区分度
  FLIGHT_DATA: '#2563EB',   // 蓝
  ENGINE_DATA: '#EF4444',   // 红
  MAINT_DATA: '#059669',    // 绿
  QUALITY_DATA: '#8B5CF6',  // 紫
  TRAIN_DATA: '#06B6D4',    // 青
  FINANCE_DATA: '#F59E0B',  // 橙
  HR_DATA: '#EC4899'        // 粉
}

/**
 * 未定义的表空间使用此颜色列表轮转
 */
const FALLBACK_COLORS = [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.warning, CHART_COLORS.purple, '#EC4899', CHART_COLORS.cyan, '#F97316', '#6366F1', '#84CC16', CHART_COLORS.danger, '#7C3AED', '#0891B2', '#EA580C', '#4338CA', '#65A30D']

/**
 * 截断字符串，超长部分以省略号结尾
 * 用于关系边标注的字段名展示，避免边标签过长导致图内拥挤
 * @param {string} s - 待截断字符串
 * @param {number} max - 最大长度
 * @returns {string} 截断后的字符串
 */
function truncate(s, max) {
  if (!s) return ''
  s = String(s)
  return s.length > max ? s.slice(0, max) + '…' : s
}

/**
 * 估算文本渲染宽度（px）：CJK 字符按全宽、ASCII 按约 0.58 倍宽计算
 * 用于让 roundRect 节点尺寸随内部标签文字自适应，避免文字溢出节点边界
 * @param {string} text - 待测量文本
 * @param {number} fontSize - 字号
 * @returns {number} 估算宽度（px）
 */
function measureTextWidth(text, fontSize) {
  let w = 0
  const s = String(text || '')
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i)
    // CJK 区段（含中文、全角标点）按全宽计算
    if ((code >= 0x2E80 && code <= 0x9FFF) || (code >= 0xF900 && code <= 0xFFFD)) {
      w += fontSize
    } else {
      w += fontSize * 0.58
    }
  }
  return Math.round(w)
}

/**
 * 十六进制颜色按比例变浅/变深，用于构建同色系的渐变与内外环层次
 * @param {string} hex - #RRGGBB 或 #RGB
 * @param {number} ratio - 混合比例（-1~1，>0 向白变浅，<0 向黑变深，0 保持）
 * @returns {string} #RRGGBB
 */
function tint(hex, ratio) {
  if (!hex) hex = CHART_COLORS.primary
  let h = String(hex).replace('#', '')
  if (h.length === 3) h = h.replace(/./g, c => c + c)
  const num = parseInt(h, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  const mix = ratio > 0 ? 255 : 0
  const t = Math.abs(ratio)
  const rr = Math.round(r + (mix - r) * t)
  const gg = Math.round(g + (mix - g) * t)
  const bb = Math.round(b + (mix - b) * t)
  return `#${((1 << 24) + (rr << 16) + (gg << 8) + bb).toString(16).slice(1)}`
}

/**
 * 颜色转为带透明度的 rgba，用于阴影/发光/浅层
 * @param {string} hex - #RRGGBB
 * @param {number} alpha - 透明度 0~1
 * @returns {string} rgba(...)
 */
function hexA(hex, alpha) {
  if (!hex) hex = CHART_COLORS.primary
  let h = String(hex).replace('#', '')
  if (h.length === 3) h = h.replace(/./g, c => c + c)
  const num = parseInt(h, 16)
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

/**
 * 按表空间名获取颜色（含轮转备用）
 * @param {string} ts - 表空间名称
 * @param {number} index - 表空间在 categories 中的索引（用于 fallback 轮转，同一表空间应传入相同值）
 * @param {Object} [colors] - 自定义表空间颜色映射（优先使用）
 * @returns {string} 颜色十六进制值
 */
function getTablespaceColor(ts, index, colors) {
  return (colors && colors[ts]) || TABLESPACE_COLORS[ts] || FALLBACK_COLORS[index % FALLBACK_COLORS.length]
}

/**
 * 构建 ECharts graph option 对象
 * @param {Array} nodes - 图节点列表
 * @param {Array} edges - 图边列表
 * @param {Array} categories - 分类列表（表空间）
 * @param {Object} options - 额外配置选项
 * @param {Object} [options.tablespaceColors] - 自定义表空间颜色映射
 * @param {Object} [options.categoryIndexMap] - 分类名称到索引的映射
 * @param {string} [options.searchKeyword] - 搜索关键字
 * @param {string} [options.highlightedNode] - 高亮显示的节点名称
 * @param {Array} [options.filteredNodeIds] - 过滤后的节点ID列表
 * @returns {Object} ECharts option 配置对象
 */
export function buildGraphOption(nodes, edges, categories, options = {}) {
  // 按可见真实节点数量分档的参数化配置（模板档位）
  const visibleRealCount = (nodes || []).filter(n => !n.isGroup).length
  const perf = computePerformanceTier(visibleRealCount)
  const tier = perf.tier
  const forceByTier = { 1:{repulsion:900,edgeLength:[220,380],gravity:0.02,friction:0.55,layoutAnimation:false,animDur:800,large:false,largeThreshold:Infinity}, 2:{repulsion:900,edgeLength:[220,380],gravity:0.02,friction:0.55,layoutAnimation:false,animDur:400,large:true,largeThreshold:100}, 3:{repulsion:900,edgeLength:[220,380],gravity:0.02,friction:0.55,layoutAnimation:false,animDur:400,large:true,largeThreshold:80} }[tier]
  const edgeLabelShow = (tier === 1)
  const edgeLineShadowBlur = (tier === 1) ? 3 : 0
  const edgeOpacity = (tier === 1) ? 0.88 : 0.65
  const nodeShadowBlur = (tier === 1) ? 10 : 0
  const nodeLabelLines = (tier === 1) ? 2 : 1
  const nodeSymbolSizeScale = (tier === 1) ? 1.0 : 0.65
  const nodeLabelDistance = (tier === 1) ? 8 : 12
  // 表空间颜色配置，使用自定义或默认颜色
  const tablespaceColors = options.tablespaceColors || TABLESPACE_COLORS
  // 分类索引映射
  const categoryIndexMap = options.categoryIndexMap || {}
  // 搜索关键字
  const searchKeyword = options.searchKeyword || ''
  // 高亮节点
  const highlightedNode = options.highlightedNode || null
  // 将 filteredNodeIds 转为 Set，避免 Vue 2 Pinia 响应式代理导致 .includes() 不可用
  const filteredNodeIdsRaw = options.filteredNodeIds || null
  const filteredNodeSet = filteredNodeIdsRaw
    ? new Set(Array.isArray(filteredNodeIdsRaw) ? filteredNodeIdsRaw : [])
    : null

  // 真正过滤：只保留匹配筛选条件的节点和边（而非仅改透明度）
  // 这样力导向布局会自动为可见节点重新排列，效果直观
  const visibleNodes = filteredNodeSet
    ? nodes.filter(n => filteredNodeSet.has(n.name))
    : nodes

  // 可见节点名称集合，用于过滤边
  const visibleNodeNames = new Set(visibleNodes.map(n => n.name))
  const visibleEdges = filteredNodeSet
    ? edges.filter(e => visibleNodeNames.has(e.source) && visibleNodeNames.has(e.target))
    : edges

  // 构建节点样式
  // 关键：同一表空间的节点必须使用相同颜色
  // 1. 优先使用节点自身的 tablespace 字段获取颜色（比从 categories 间接取更可靠）
  // 2. fallback 使用 n.category（表空间索引）而非节点索引，确保同一表空间的 fallback 颜色一致
  // 视觉：外层表空间色深色描边 + 内部同色系渐变填充 + 柔和阴影；标签两行（表名加粗 + 表空间灰字）
  const echartsNodes = visibleNodes.map((n, index) => {
    // 群虚拟节点：直接复用 buildClusterView 产出的自带样式/标签（roundRect + 富文本多行 + 表计数徽标）
    if (n.isGroup) {
      return {
        name: n.name,
        symbolSize: n.symbolSize || 50,
        symbol: n.symbol || 'roundRect',
        category: n.category,
        tablespace: n.tablespace || '',
        isGroup: true,
        groupKey: n.groupKey,
        tableCount: n.tableCount,
        groupMode: n.groupMode,
        displayName: n.displayName,
        isOrphan: false,
        label: n.label || { show: true, position: 'inside' },
        itemStyle: n.itemStyle || {},
        emphasis: n.emphasis || { focus: 'adjacency' }
      }
    }
    // 优先使用节点自身的 tablespace 字段，其次从 categories 获取
    const catName = n.tablespace || (categories[n.category] && categories[n.category].name) || ''
    // 使用 n.category（表空间索引）作为 fallback 轮转依据，确保同一表空间节点颜色一致
    const color = getTablespaceColor(catName, n.category != null ? n.category : index, tablespaceColors)
    const isHighlighted = highlightedNode === n.name
    const baseSize = ( (n.parentRefCount>0 ? 40+Math.min(n.parentRefCount*6,40) : (n.isOrphan?36:52)) ) * nodeSymbolSizeScale
    const domainTag = (n.domain && !n.isOrphan) ? ` {log|${n.domain}}` : ''
    // 节点宽高按标签文本实测宽度自适应：宽 = max(基础尺寸, 最长行文本宽+左右内边距)，高 = 行数×行高+上下内边距
    // 超长表名截断显示（完整名称在 tooltip 中展示），并对节点宽度封顶避免个别节点过宽
    const rawName = String(n.name || '')
    const dispName = rawName.length > 20 ? rawName.slice(0, 19) + '…' : rawName
    const nameLineW = measureTextWidth(dispName, 12) + (domainTag ? measureTextWidth(n.domain, 9) + 12 : 0)
    const tsLineW = (nodeLabelLines >= 2) ? measureTextWidth(n.tablespace || '', 10) : 0
    const textW = Math.max(nameLineW, tsLineW)
    const lineCount = (nodeLabelLines >= 2) ? 2 : 1
    const boxW = Math.min(260, Math.max(Math.round(baseSize), textW + 24))
    const boxH = Math.max(Math.round(baseSize * 0.7), lineCount * 17 + 14)
    // 双层渐变：下浅上深，模拟球形立体感
    const gradientFill = {
      type: 'linear',
      x: 0, y: 0, x2: 0, y2: 1,
      colorStops: [
        { offset: 0, color: tint(color, 0.55) },
        { offset: 0.55, color: tint(color, 0.18) },
        { offset: 1, color: color }
      ]
    }

    return {
      name: n.name,
      category: n.category,
      symbol: 'roundRect',
      // roundRect 支持 [宽, 高] 数组：宽随文字自适应，高按行数计算，确保文字完整展示在节点内
      symbolSize: isHighlighted ? [boxW + 26, boxH + 26] : [boxW, boxH],
      itemStyle: {
        color: n.isOrphan ? hexA(color, 0.32) : gradientFill,
        borderColor: isHighlighted ? CHART_COLORS.danger : tint(color, -0.15),
        borderWidth: isHighlighted ? 3 : 2,
        shadowBlur: isHighlighted ? 22 : nodeShadowBlur,
        shadowColor: isHighlighted ? hexA(CHART_COLORS.danger, 0.55) : hexA(color, 0.35),
        borderRadius: 10
      },
      label: {
        show: true,
        position: 'inside',
        distance: nodeLabelDistance,
        formatter: (p) => {
          const d = p.data
          if (nodeLabelLines < 2) {
            return `{name|${dispName}}`
          }
          if (d.isOrphan) {
            return `{name|${dispName}}\n{tabs|${d.tablespace || ''}}`
          }
          return `{name|${dispName}}${domainTag}\n{tabs|${d.tablespace || ''}}`
        },
        rich: {
          name: { fontSize: 12, fontWeight: 'bold', color: '#ffffff', lineHeight: 16, textShadowColor: 'rgba(0,0,0,0.2)', textShadowBlur: 2 },
          tabs: { fontSize: 10, color: 'rgba(255,255,255,0.9)', lineHeight: 14, textShadowColor: 'rgba(0,0,0,0.15)', textShadowBlur: 1 },
          log: { fontSize: 9, color: '#fff7ed', backgroundColor: 'rgba(0,0,0,0.25)', padding: [1, 4], borderRadius: 3, textShadowColor: 'rgba(0,0,0,0.2)', textShadowBlur: 1 },
          orphan: { fontSize: 9, color: '#4b5563', backgroundColor: 'rgba(255,255,255,0.6)', padding: [1, 4], borderRadius: 3 }
        }
      },
      tablespace: n.tablespace,
      parentRefCount: n.parentRefCount || 0,
      isOrphan: n.isOrphan
    }
  })

  // 构建边样式
  const echartsEdges = visibleEdges.map(e => {
    // 关系边直接标注字段关系（父字段 → 子字段），多个字段用逗号连接并截断，避免标签拥挤。
    // 注意：edgeLabel 为静态字符串，可直接被 JSON 深拷贝保留；函数 formatter 则依赖 preserveFunctions=true。
    const parentCols = (e.parentColumn || '').split('；').filter(Boolean)
    const childCols = (e.childColumn || '').split('；').filter(Boolean)
    const edgeLabel = (truncate(parentCols.join(',') || '?', 10) || '?') + ' → ' + (truncate(childCols.join(',') || '?', 10) || '?')
    // 字段对数量越多边越粗；跨空间用暖色高亮、同空间用中性冷色
    const fieldCount = Math.max(parentCols.length, childCols.length)
    const baseWidth = e.verified ? 2 : 1.2
    const lineWidth = baseWidth + Math.min(fieldCount * 0.6, 2.2)
    const lineColor = e.verified
      ? (e.confidence >= 0.8 ? '#2ecc71' : (e.confidence >= 0.5 ? '#f5a623' : '#e74c3c'))
      : (e.crossSpace ? '#9b8cff' : '#b7c0cd')
    return {
      source: e.source,
      target: e.target,
      lineStyle: {
        type: e.verified ? 'solid' : 'dashed',
        width: lineWidth,
        color: lineColor,
        curveness: e.crossSpace ? 0.32 : 0.12,
        shadowBlur: e.crossSpace ? edgeLineShadowBlur : Math.floor(edgeLineShadowBlur/2),
        shadowColor: hexA(lineColor, 0.45),
        opacity: e.crossSpace ? edgeOpacity : edgeOpacity*0.9
      },
      parentColumn: e.parentColumn,
      childColumn: e.childColumn,
      parentTablespace: e.parentTablespace,
      childTablespace: e.childTablespace,
      crossSpace: e.crossSpace,
      label: {
        show: edgeLabelShow,
        fontSize: 10,
        color: '#506070',
        backgroundColor: hexA('#ffffff', 0.82),
        padding: [2, 5],
        borderRadius: 9,
        borderWidth: 0.5,
        borderColor: hexA(lineColor, 0.35),
        distance: 12,
        formatter: edgeLabel
      }
    }
  })

  // 构建分类样式
  // 使用与节点相同的颜色逻辑，确保 category 颜色与节点颜色一致
  const echartsCategories = categories.map((c, idx) => {
    const color = getTablespaceColor(c.name, idx, tablespaceColors)
    return {
      name: c.name,
      itemStyle: { color }
    }
  })

  // 返回完整的 ECharts 配置
  const option = {
    title: {
      text: '数据流向地图',
      subtext: '仅显示 APPROVED 关系（parent→child 方向）',
      left: 'center',
      top: 10,
      textStyle: { fontSize: 16, color: CHART_COLORS.textPrimary },
      subtextStyle: { fontSize: 12, color: CHART_COLORS.textMuted }
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255,255,255,0.97)',
      borderColor: '#dde3ee',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#243447', fontSize: 12 },
      // 阴影与圆角让提示框更精致
      extraCssText: 'box-shadow: 0 6px 22px rgba(15,30,60,0.14); border-radius:8px; line-height:1.6;',
      formatter(params) {
        // 边类型的提示框
        if (params.dataType === 'edge') {
          const d = params.data
          const dirColor = d.crossSpace ? '#7d6bd6' : '#506070'
          const crossTag = d.crossSpace
            ? '<div style="margin-top:6px;"><span style="background:#efe9ff;color:#7d6bd6;padding:1px 7px;border-radius:9px;font-size:11px;">跨空间</span></div>'
            : ''
          return `<div style="font-weight:600;color:#243447;margin-bottom:6px;">字段关系</div>` +
            `<div style="color:${dirColor};font-size:11px;">${escapeHtml(d.parentTablespace)}</div>` +
            `<div style="font-weight:600;">· ${escapeHtml(d.source)}.<b style="color:#2e51a0;">${escapeHtml(d.parentColumn)}</b></div>` +
            `<div style="color:${dirColor};font-size:11px;">↓ ${escapeHtml(d.childTablespace)}</div>` +
            `<div style="font-weight:600;">· ${escapeHtml(d.target)}.<b style="color:#2e51a0;">${escapeHtml(d.childColumn)}</b></div>` +
            crossTag
        }
        // 节点类型的提示框
        if (params.dataType === 'node') {
          const d = params.data
          const domainTag = (d.domain && !d.isOrphan) ? ` <b style="color:#b34700;">${escapeHtml(d.domain)}</b>` : ''
          const ref = (d.parentRefCount > 0) ? `<div style="color:#7a869a;margin-top:4px;">相关子表 ${d.parentRefCount} 张</div>` : ''
          const orphan = d.isOrphan ? '<div style="color:#cfd6e0;margin-top:4px;">孤立节点</div>' : ''
          return `<div style="font-weight:600;color:#243447;">${escapeHtml(d.name)}${domainTag}</div>` +
            `<div style="color:#7a869a;">${escapeHtml(d.tablespace)}</div>${ref}${orphan}`
        }
        return escapeHtml(params.name) || ''
      }
    },
    legend: {
      data: echartsCategories.map(c => c.name),
      bottom: 10,
      icon: 'circle',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 16,
      textStyle: { fontSize: 12, color: '#506070' }
    },
    series: [{
      type: 'graph',
      layout: 'force',
      data: echartsNodes,
      links: echartsEdges,
      categories: echartsCategories,
      roam: true,
      draggable: true,
      focusNodeAdjacency: true,
      // 力导向布局：适当增大斥力与边距，让节点和边标签更舒展
      force: { repulsion: forceByTier.repulsion, edgeLength: forceByTier.edgeLength, gravity: forceByTier.gravity, friction: forceByTier.friction },
      // 布局期间播放过渡动画
      layoutAnimation: forceByTier.layoutAnimation,
      // 边箭头样式：清晰的渐变指向箭头
      edgeSymbol: ['none', 'arrow'],
      edgeSymbolSize: [4, 13],
      // 注意：不在此设置全局 label，允许每个节点（及群节点）的 data.label 独立控制样式
      lineStyle: {
        opacity: 0.55,
        width: 1.4,
        curveness: 0.12
      },
      emphasis: {
        focus: 'adjacency',
        itemStyle: { shadowBlur: 20, shadowColor: 'rgba(0,0,0,0.22)' },
        label: { fontWeight: 'bold' },
        lineStyle: { width: 4, opacity: 1 }
      },
      animationDuration: forceByTier.animDur,
      animationEasingUpdate: 'quinticInOut',
      animationThreshold: 800,
      large: forceByTier.large,
      largeThreshold: forceByTier.largeThreshold
    }]
  }
  option._meta = { tier: perf, visibleRealCount, force: forceByTier, generatedAt: Date.now() }
  return option
}

export function computePerformanceTier(visibleRealNodeCount) {
  const N = Math.max(0, visibleRealNodeCount | 0)
  if (N <= 40) return { tier: 1, label: '精美档' }
  if (N <= 150) return { tier: 2, label: '均衡档' }
  return { tier: 3, label: '超限档' }
}

const _GROUP_KEY_PREFIX = 'GRP::'
function _resolveGroupKey(node, mode) {
  const t = v => (v || '').trim()
  if (mode === 'layer') return `layer:${t(node.layerType) || node.layer ? t(node.layerType || node.layer) : '(未分层)'}`
  if (mode === 'domain') return `domain:${t(node.domainName) || node.domain ? t(node.domainName || node.domain) : '(未归属业务域)'}`
  return `tablespace:${t(node.tablespace) || '(未归属表空间)'}`
}
function _resolveGroupDisplayName(groupKey, mode) {
  const raw = groupKey.split(':').slice(1).join(':')
  if (mode === 'layer') {
    const M = { ODS:'ODS · 贴源层', DWD:'DWD · 明细层', DWS:'DWS · 汇总层', DIM:'DIM · 维度层', ADS:'ADS · 应用层', STG:'STG · 暂存层' }
    return M[raw] || raw
  }
  if (mode === 'domain') return raw || '(未归属业务域)'
  return raw
}
const LAYER_COLOR_PALETTE = { ODS:'#3b82f6', DWD:'#06b6d4', DWS:'#8b5cf6', DIM:'#94a3b8', ADS:'#f97316', STG:'#64748b', '(未分层)':'#9ca3af' }
const DOMAIN_COLOR_ROTATE = ['#1677ff','#13c2c2','#52c41a','#faad14','#eb2f96','#722ed1','#f5222d','#2f54eb','#a0d911','#fa8c16','#7c3aed','#0891b2']
function _buildGroupDefinitions(rawNodes, mode, categories) {
  const tablespaceCategoryIdx = {}
  ;(categories || []).forEach((c,i)=>{ tablespaceCategoryIdx[c.name] = i })
  const m = new Map()
  rawNodes.forEach(n => {
    const k = _resolveGroupKey(n, mode)
    if (!m.has(k)) m.set(k, { groupKey:k, mode, members:[], primaryTablespace:n.tablespace||'', hasOrphan:false, color:null, categoryIdx:0 })
    const g = m.get(k)
    g.members.push(n)
    if (n.isOrphan) g.hasOrphan = true
  })
  let domainPtr = 0
  m.forEach(g => {
    if (mode === 'tablespace') {
      const tsName = g.groupKey.replace(/^tablespace:/,'')
      g.color = tint(getTablespaceColor(tsName, 0, undefined), 0.18)
      g.categoryIdx = tablespaceCategoryIdx[tsName] != null ? tablespaceCategoryIdx[tsName] : 0
    } else if (mode === 'layer') {
      g.color = LAYER_COLOR_PALETTE[g.groupKey.replace(/^layer:/,'')] || '#94a3b8'
    } else {
      g.color = DOMAIN_COLOR_ROTATE[domainPtr++ % DOMAIN_COLOR_ROTATE.length]
    }
  })
  return m
}
function aggregateGroupEdges(rawEdges, groupMembershipMap) {
  const bucket = new Map()
  rawEdges.forEach(e => {
    const sg = groupMembershipMap.get(e.source)
    const tg = groupMembershipMap.get(e.target)
    if (!sg || !tg || sg === tg) return
    const key = `${sg}__V__${tg}`
    if (!bucket.has(key)) bucket.set(key, { source:sg, target:tg, realEdgeCount:0, verifiedCount:0, confSum:0, crossSpace:false })
    const b = bucket.get(key)
    b.realEdgeCount++
    if (e.verified) b.verifiedCount++
    b.confSum += (typeof e.confidence === 'number' ? e.confidence : (e.autoDiscovered ? 0.78 : 0.92))
    if (e.crossSpace) b.crossSpace = true
  })
  const result = []
  bucket.forEach(b => {
    const vr = b.verifiedCount / Math.max(1, b.realEdgeCount)
    let color = 'rgba(120,130,150,0.75)'
    if (vr >= 0.8) color = '#10b981'
    else if (vr >= 0.5) color = '#f59e0b'
    result.push({
      source: _GROUP_KEY_PREFIX + b.source, target: _GROUP_KEY_PREFIX + b.target,
      isAggregatedEdge: true, realEdgeCount: b.realEdgeCount, verifiedCount: b.verifiedCount,
      confidenceAvg: +(b.confSum / Math.max(1,b.realEdgeCount)).toFixed(2),
      crossSpace: b.crossSpace, verifiedRatio: +vr.toFixed(2),
      label: { show: b.realEdgeCount >= 3, formatter: `跨×${b.realEdgeCount}`, color:'#555', fontSize:11, backgroundColor: b.crossSpace ? 'rgba(114,46,209,0.10)' : 'rgba(255,255,255,0.85)', padding:[2,5], borderRadius:3 },
      lineStyle: { color, opacity:0.72, width: Math.min(1.2 + Math.sqrt(b.realEdgeCount)*0.9, 6), curveness:0.18, type:'solid', shadowBlur:0 }
    })
  })
  return result
}
export function buildClusterView(rawNodes, rawEdges, mode, expandedKeys = [], limit = 150) {
  const expandedSet = new Set(Array.isArray(expandedKeys) ? expandedKeys : [])
  const groupDefs = _buildGroupDefinitions(rawNodes, mode)
  const nodeToGroup = new Map()
  rawNodes.forEach(n => nodeToGroup.set(n.name, _resolveGroupKey(n, mode)))
  const visibleNodes = []
  let visibleRealNodeCount = 0
  const groupIndex = {}
  let groupCount = 0
  let expandedGroupCount = 0
  groupDefs.forEach((g, gkey) => {
    groupCount++
    const expanded = expandedSet.has(gkey)
    const memberSet = new Set(g.members.map(m => m.name))
    let innerEdgeCount = 0
    let crossEdgeCount = 0
    rawEdges.forEach(e => {
      const sIn = memberSet.has(e.source)
      const tIn = memberSet.has(e.target)
      if (sIn && tIn) innerEdgeCount++
      if (sIn !== tIn) crossEdgeCount++
    })
    const gi = { groupKey:gkey, displayName:_resolveGroupDisplayName(gkey, mode), tableCount:g.members.length, innerEdgeCount, crossEdgeCount, hasOrphan:g.hasOrphan, members:g.members, color:g.color, categoryIdx:g.categoryIdx, primaryTablespace:g.primaryTablespace }
    groupIndex[gkey] = gi
    if (expanded) {
      expandedGroupCount++
      g.members.forEach(m => visibleNodes.push({ ...m }))
      visibleRealNodeCount += g.members.length
    } else {
      const sz = 44 + Math.round(1.2*Math.sqrt(Math.max(1, gi.tableCount)))
      const crossStroke = Math.min(2 + gi.crossEdgeCount/10, 6)
      // 群节点宽高按标签两行文字（群名 + 计数行）实测宽度自适应，避免文字溢出 roundRect 边界
      const subText = `×${gi.tableCount} 表 · 内${gi.innerEdgeCount} 跨${gi.crossEdgeCount}`
      const headW = measureTextWidth(gi.displayName, 13)
      const subW = measureTextWidth(subText, 11)
      const textW = Math.max(headW, subW)
      const boxW = Math.max(sz, textW + 28)
      const boxH = Math.max(sz, 17 + 15 + 16)
      visibleNodes.push({
        name: _GROUP_KEY_PREFIX + gkey, isGroup:true, groupKey:gkey, groupMode:mode,
        displayName: gi.displayName, tablespace: g.primaryTablespace, category: g.categoryIdx,
        tableCount: gi.tableCount, innerEdgeCount: gi.innerEdgeCount, crossEdgeCount: gi.crossEdgeCount,
        hasOrphan: gi.hasOrphan, symbolSize: [boxW, boxH], symbol:'roundRect', isOrphan:false, parentRefCount:0,
        label: { show:true, position:'inside', formatter:`{head|${gi.displayName}}\n{sub|×${gi.tableCount} 表 · 内${gi.innerEdgeCount} 跨${gi.crossEdgeCount}}`, rich:{ head:{ color:'#fff', fontSize:13, fontWeight:600, padding:[0,0,2,0] }, sub:{ color:'rgba(255,255,255,0.88)', fontSize:11, padding:[2,0,0,0] } } },
        itemStyle: { color:g.color, borderColor:hexA(g.color,0.55), borderWidth:crossStroke, borderRadius:8, shadowBlur:4, shadowColor:hexA(g.color,0.35) },
        emphasis: { focus:'adjacency', itemStyle:{ shadowBlur:18, borderWidth:Math.min(crossStroke+1,7) }, label:{ show:true } }
      })
    }
  })
  const aggregatedEdges = aggregateGroupEdges(rawEdges, nodeToGroup)
  const visibleRealNames = new Set(visibleNodes.filter(n => !n.isGroup).map(n => n.name))
  const visibleGroupKeys = new Set(visibleNodes.filter(n => n.isGroup).map(n => n.groupKey))
  const innerEdges = rawEdges.filter(e => visibleRealNames.has(e.source) && visibleRealNames.has(e.target))
  const strip = gk => gk.replace(_GROUP_KEY_PREFIX,'')
  const visibleAggEdges = aggregatedEdges.filter(a => {
    const sg = strip(a.source), tg = strip(a.target)
    const pair = visibleGroupKeys.has(sg) && visibleGroupKeys.has(tg)
    const oneVirOtherExp = (visibleGroupKeys.has(sg) && expandedSet.has(tg)) || (visibleGroupKeys.has(tg) && expandedSet.has(sg))
    return pair || oneVirOtherExp
  })
  const crossGroupEdgeCount = visibleAggEdges.reduce((s,a)=>s+a.realEdgeCount,0)
  const innerEdgeCount = innerEdges.length
  const tier = computePerformanceTier(visibleRealNodeCount)
  const willExceed = visibleRealNodeCount > limit
  return {
    visibleNodes: [...visibleNodes],
    visibleEdges: [...visibleAggEdges, ...innerEdges],
    stats: { groupCount, expandedGroupCount, visibleRealNodeCount, crossGroupEdgeCount, innerEdgeCount, groupIndex, capacityUsedPct: Math.round(visibleRealNodeCount/Math.max(1,limit)*100), limit, tier },
    willExceed, tier
  }
}

/**
 * 深克隆：剥离 Vue 2 响应式 Proxy，返回纯 JS 对象
 * 用于 ECharts / vxe-table 等第三方库，确保传入的是纯 JS 对象
 *
 * 【性能优化】使用 JSON.parse(JSON.stringify()) 替代递归克隆：
 * - 递归克隆在 option 对象较大时（节点/边数多）性能较差
 * - JSON 方式更快，且能自动剥离 Vue 2 响应式 Proxy
 * - 不保留函数引用，但 ECharts option 中无自定义函数（formatter 使用内置模板）
 * - 如需保留函数，可传入 preserveFunctions=true 使用递归方式
 *
 * @param {any} obj - 待克隆的值（可能是 Vue 2 reactive Proxy）
 * @param {boolean} [preserveFunctions=false] - 是否保留函数引用（递归方式）
 * @returns {any} 纯 JS 值（无 Proxy 包装）
 */
export function deepClonePlain(obj, preserveFunctions = false) {
  if (obj === null || obj === undefined) return obj
  if (typeof obj !== 'object') return obj

  // 快速路径：使用 JSON 序列化（性能更好，适合大对象）
  // ECharts option 中无自定义函数，JSON 方式足够
  if (!preserveFunctions) {
    try {
      return JSON.parse(JSON.stringify(obj))
    } catch (e) {
      // JSON 序列化失败（如含循环引用），回退到递归方式
      console.warn('deepClonePlain: JSON 序列化失败，使用递归方式', e)
      return deepClonePlainRecursive(obj, new Set())
    }
  }

  // 保留函数时使用递归方式
  return deepClonePlainRecursive(obj, new Set())
}

/**
 * 递归深克隆（内部方法）：剥离 Vue 2 响应式 Proxy，保留函数引用
 * @param {any} obj - 待克隆的值
 * @param {Set} seen - 循环引用检测集合
 * @returns {any} 纯 JS 值
 */
function deepClonePlainRecursive(obj, seen) {
  if (obj === null || obj === undefined) return obj
  if (typeof obj !== 'object') return obj
  if (typeof obj === 'function') return obj
  // 循环引用检测：Vue 2 响应式对象有 __ob__ 属性自引用，会导致无限递归栈溢出
  if (seen.has(obj)) return '[Circular]'
  seen.add(obj)
  // Vue 2 内部属性（Observer/Dep 等）跳过，只克隆业务数据
  const SKIP_KEYS = new Set(['__ob__', '__vue__', '__vueParent__', '_isVue', '_data', '_computedWatchers', '__reactive__', '__raw'])
  // 数组类型的递归克隆
  if (Array.isArray(obj)) return obj.map(item => deepClonePlainRecursive(item, seen))
  // 对象类型的递归克隆
  const result = {}
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && !SKIP_KEYS.has(key)) {
      result[key] = deepClonePlainRecursive(obj[key], seen)
    }
  }
  return result
}

// 导出表空间颜色常量
export { TABLESPACE_COLORS }
