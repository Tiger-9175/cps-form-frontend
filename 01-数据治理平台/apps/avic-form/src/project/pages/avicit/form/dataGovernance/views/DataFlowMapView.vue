<!--
  数据流向地图页面视图组件
  功能：以图形化方式展示数据表之间的数据流向关系，支持搜索、筛选、跨空间显示等交互功能
-->
<template>
<div class="dataflow-view">
  <!-- 页面标题栏 -->
  <div class="page-section-header">
    <h3 class="page-title">
      <span class="title-bar"></span>
      数据流向地图
    </h3>
    <span style="color: #999; font-size: 12px; white-space: nowrap;">（全局血缘总览·只读）</span>
  </div>
  <!-- 顶部搜索筛选栏 -->
  <div class="dataflow-header">
  <DataFlowSearchBar
    :search-keyword="localSearchKeyword"
    :tablespaces="localCategories"
    :selected-tablespaces="localSelectedTablespaces"
    :layer-types="layerTypes"
    :selected-layers="localSelectedLayers"
    :domains="domainOptions"
    :selected-domains="localSelectedDomains"
    :show-cross-space="localShowCrossSpaceOnly"
    :show-orphan="localShowOrphanNodes"
    :cluster-mode="localClusterMode"
    :cluster-options="localClusterOptions"
    @search="onSearch"
    @filter-tablespaces="onFilterTablespaces"
    @filter-layers="onFilterLayers"
    @filter-domains="onFilterDomains"
    @toggle-cross-space="onToggleCrossSpace"
    @toggle-orphan="onToggleOrphan"
    @cluster-mode-change="onClusterModeChange"
    />
</div>
<!-- 统计信息面板 -->
<DataFlowStatsPanel
  :nodes="localNodes"
  :edges="localEdges"
  :cluster-stats="localClusterStats"
  :allow-expand-all="allowExpandAll"
  :allow-collapse-all="allowCollapseAll"
  @panel-action="handleStatsPanelAction"
  />
  <!-- 图形展示容器 -->
  <div class="dataflow-graph-container">
    <!-- 加载中状态 -->
    <a-spin v-if="localLoading" tip="加载图数据..." />
    <template v-else>
      <!-- 降级/警示条（补丁 B：ready 与 empty 两态均可见；error 态由下方错误块统一承载） -->
      <template v-if="graphState === 'ready' || graphState === 'empty'">
        <!-- P1-3：表清单/表空间加载失败 → 降级为「不过滤白名单 + 顶部警示」 -->
        <a-alert
          v-if="tablespaceLoadFailed"
          type="warning"
          show-icon
          class="dataflow-degrade-alert"
          message="表清单未加载成功，当前显示全部关系（未经表空间白名单过滤），数据可能包含未纳管的表"
        />
        <!-- P0-4：表业务元数据加载失败 → 分层/业务域信息缺失，降级渲染 -->
        <a-alert
          v-else-if="tableMetaLoadFailed"
          type="warning"
          show-icon
          class="dataflow-degrade-alert"
          message="表业务元数据（分层/数据架构）加载失败，地图已降级渲染，部分筛选维度可能不可用"
        />
        <!-- P0-4：增强关系接口失败但回退成功 → 软降级提示（补丁 B：empty 态同样可见，不再只剩一闪而过的 toast） -->
        <a-alert
          v-else-if="relationsDegraded"
          type="warning"
          show-icon
          class="dataflow-degrade-alert"
          message="增强血缘关系接口加载失败，当前显示的是关系配置回退数据"
        />
      </template>
      <!-- 关系图组件 -->
      <DataFlowGraph
        v-if="graphState === 'ready'"
        :option="localGraphOption"
        :option-version="localOptionVersion"
        @node-click="onNodeClick"
        @edge-hover="onEdgeHover"
        @group-toggle="handleGroupToggle"
      />
      <!-- 加载失败状态（P0-4：与「暂无数据」明确区分） -->
      <div v-else-if="graphState === 'error'" class="dataflow-error-state">
        <a-alert
          type="error"
          show-icon
          message="数据流向地图加载失败"
          :description="loadErrorDescription"
        />
        <a-button
          type="primary"
          icon="reload"
          class="dataflow-error-retry"
          @click="onRetryLoad"
        >重试</a-button>
      </div>
      <!-- 真·无任何关系数据状态 -->
      <a-empty v-else description="暂无数据" />
    </template>
  </div>
  </div>
</template>
<script>
// 导入统一数据服务（替代 Pinia store）
import relationService from '../data/relationService'
import { normalizePage } from '../utils/pageResult'
// 导入图配置工具函数和常量（B+C：聚类、档位、深克隆）
import { buildGraphOption, buildClusterView, computePerformanceTier, TABLESPACE_COLORS, deepClonePlain } from '../utils/graph-config'
// 导入关系图组件
import DataFlowGraph from '../components/DataFlowGraph.vue'
// 导入搜索栏组件
import DataFlowSearchBar from '../components/DataFlowSearchBar.vue'
// 导入统计面板组件
import DataFlowStatsPanel from '../components/DataFlowStatsPanel.vue'

export default {
  name: 'DataFlowMapView',
  components: { DataFlowGraph, DataFlowSearchBar, DataFlowStatsPanel },
  computed: {
    // 一键展开可用：处于聚类模式，存在仍折叠的群，且全量展开后不超 150 上限
    allowExpandAll() {
      const nc = !this.localClusterMode || this.localClusterMode === 'none'
      if (nc) return false
      const cs = this.localClusterStats || {}
      const collapsed = (cs.groupCount || 0) - (cs.expandedGroupCount || 0)
      return collapsed > 0 && (this.localCandidateRealCount || 0) <= this.EXPAND_LIMIT
    },
    // 折叠全部可用：存在已展开的群
    allowCollapseAll() {
      return Array.isArray(this.localExpandedGroupKeys) && this.localExpandedGroupKeys.length > 0
    },
    // P0-4：是否存在「加载失败」——关系数据完全拿不到，或表清单/表空间加载失败
    hasLoadFailure() {
      return this.relationsLoadFailed || this.tablespaceLoadFailed
    },
    // P0-4：失败态原因描述（供 a-alert description 展示，把后端 errorDesc 透出到界面）
    loadErrorDescription() {
      const parts = []
      if (this.tablespaceLoadFailed && this.tablespaceErrorMessage) {
        parts.push('表清单/表空间信息：' + this.tablespaceErrorMessage)
      }
      if (this.tableMetaLoadFailed && this.tableMetaErrorMessage) {
        parts.push('表业务元数据：' + this.tableMetaErrorMessage)
      }
      if (this.relationsLoadFailed && this.relationsErrorMessage) {
        parts.push('血缘关系数据：' + this.relationsErrorMessage)
      }
      return parts.length ? parts.join('；') : '请稍后重试，或联系管理员排查后端接口。'
    },
    // P0-4：渲染状态机 loading / ready / error / empty（核心：区分「加载失败」与「真·无数据」）
    graphState() {
      if (this.localLoading) return 'loading'
      const hasEdges = Array.isArray(this.localRawEdges) && this.localRawEdges.length > 0
      const hasNodes = Array.isArray(this.localRawNodes) && this.localRawNodes.length > 0
      // 有可渲染数据即渲染（P1-3：表空间白名单失败时也渲染全部关系 + 顶部警示）
      if (this.localDataLoaded && (hasEdges || hasNodes)) return 'ready'
      // 无可渲染数据：区分「加载失败」（显式错误态）与「真·无数据」（a-empty）
      if (this.hasLoadFailure) return 'error'
      return 'empty'
    }
  },
  data() {
    return {
      localNodes: [],
      localEdges: [],
      localCategories: [],
      localGraphOption: {},
      localSearchKeyword: '',
      localShowCrossSpaceOnly: false,
      localShowOrphanNodes: false,
      localLoading: false,
      localDataLoaded: false,
      // P0-4：加载失败显式标记（用于模板层区分「加载失败」与「真·无数据」两种视觉状态）
      tablespaceLoadFailed: false,
      relationsLoadFailed: false,
      tableMetaLoadFailed: false,
      // P0-4：增强关系接口失败但回退成功（软降级，页面顶部给 warning 提示）
      relationsDegraded: false,
      // P0-4：失败原因文案（供 a-alert description 展示）
      tablespaceErrorMessage: '',
      relationsErrorMessage: '',
      tableMetaErrorMessage: '',
      localHighlightedNode: null,
      localOptionVersion: 0,
      localAllTablesCache: [],
      localRawNodes: [],
      localRawEdges: [],
      // 三个独立筛选维度
      localSelectedTablespaces: [],
      localSelectedLayers: [],
      localSelectedDomains: [],
      layerTypes: [],
      domainOptions: [],
      // 表级元数据映射：tableName -> tablespace/layerType/domainName
      tableTablespaceMap: {},
      tableMetaMap: {},
      // ===== 聚类/性能优化状态（B+C 方案） =====
      // 单屏可见真实节点上限（聚合集群模式下的展开保护阈值）
      EXPAND_LIMIT: 150,
      localClusterMode: 'tablespace',
      localClusterOptions: [
        { value: 'tablespace', label: '按表空间' },
        { value: 'layer', label: '按数仓分层' },
        { value: 'domain', label: '按数据架构' }
      ],
      localExpandedGroupKeys: [],
      localClusterStats: { tier: 1, tierLabel: '精美档', groupCount: 0, expandedGroupCount: 0, visibleRealNodeCount: 0, limit: 150, capacityUsedPct: 0 },
      localGroupIndex: {},
      localCandidateRealCount: 0,
      rebuildTimer: null
    }
  },
  mounted() {
    this.loadAllData()
  },
  // keep-alive 激活时强制刷新图数据
  activated() {
    // B 方案短路加载：raw 数据已存在则仅重建聚类/渲染管线，避免重复拉取全量数据导致卡顿
    if (Array.isArray(this.localRawNodes) && this.localRawNodes.length > 0) {
      this.scheduleRebuild()
      return
    }
    this.localDataLoaded = false
    this.loadAllData()
  },
  // 组件方法
  methods: {
    /**
     * 重置加载失败标记（每次进入加载 / 重试时调用）
     * @returns {void}
     */
    resetLoadFailureFlags() {
      this.tablespaceLoadFailed = false
      this.relationsLoadFailed = false
      this.tableMetaLoadFailed = false
      this.relationsDegraded = false
      this.tablespaceErrorMessage = ''
      this.relationsErrorMessage = ''
      this.tableMetaErrorMessage = ''
    },
    /**
     * P0-4：从多种失败对象中提取可读错误文案。
     * request.js 响应拦截 reject 出的对象有两种形态（:99-128 实测）：
     *   1) 业务失败（success===false/0）：直接 reject 响应体 → { success, message, errorDesc, errorMsg, data }（无 .response）
     *   2) HTTP 4xx/5xx：reject axios error → error.response.data = { message, errorDesc, ... }，error.message 为英文
     *      超时/网络：reject axios error，无 .response，error.code==='ECONNABORTED'，error.message='timeout of Nms exceeded'
     * 优先级（补丁 A）：后端中文 errorDesc > response.data.message > 超时中文文案 > 业务体 errorDesc/errorMsg > 兜底 message
     * @param {*} reason 失败原因
     * @returns {string} 可读（以中文为主）错误文案
     */
    extractErrorMessage(reason) {
      if (!reason) return '未知错误'
      // 1) HTTP 错误：真实原因在后端响应体里，优先中文 errorDesc（直接读 reason.message 只会拿到 axios 英文文案）
      const respData = reason.response && reason.response.data
      if (respData) {
        if (respData.errorDesc) return respData.errorDesc
        if (respData.message) return respData.message
      }
      // 2) 超时：request.js 已把 message 转成中文、原始文案存进 rawMessage，
      //    这里优先从 rawMessage 解析秒数（可诊断），解析不到再复用已转好的中文文案。
      const rawMsg = reason.rawMessage || reason.message || ''
      if (reason.code === 'ECONNABORTED' || /timeout/i.test(rawMsg)) {
        const m = /timeout of (\d+)\s*ms/i.exec(rawMsg)
        if (m) {
          return '请求超时（' + Math.round(Number(m[1]) / 1000) + ' 秒内服务端未返回），可能是数据量过大，请稍后重试'
        }
        if (reason.rawMessage && reason.message) return reason.message
        return '请求超时，服务端未在时限内返回（可能是数据量过大，请稍后重试）'
      }
      // 3) 业务失败 reject 的响应体结构（success===false / 0）
      if (reason.errorDesc) return reason.errorDesc
      if (reason.errorMsg) return reason.errorMsg
      // 4) 兜底
      return reason.message || '未知错误'
    },
    /**
     * P0-4：统一的加载失败上报 —— 置失败标记 + 可见提示（含后端 errorDesc）。
     * @param {'tableMeta'|'tablespace'|'relations'} kind 失败的数据源
     * @param {*} reason 失败原因
     * @param {Object} [opts] - { silent: 仅置标记不弹窗 }
     * @returns {void}
     */
    reportLoadFailure(kind, reason, opts) {
      const options = opts || {}
      // 演示模式（__mockMode）下的请求拒绝不作为错误上报
      if (reason && reason.__mockMode) return
      const msg = this.extractErrorMessage(reason)
      // 补丁 C：HTTP 4xx/5xx 已由 request.js 响应拦截器（message.error, :125）提示过 →
      // 此处只置标记 + 记录文案，避免重复弹窗；业务 reject / 超时 / 网络错误（无 .response）仍由本处提示，
      // 保证「加载失败」始终有可见提示（P0-4 硬约束）。
      const alreadyToasted = !!(reason && reason.response)
      if (kind === 'tableMeta') {
        this.tableMetaLoadFailed = true
        this.tableMetaErrorMessage = msg
        if (!options.silent && !alreadyToasted && this.$message) this.$message.error('表业务元数据加载失败：' + msg)
      } else if (kind === 'tablespace') {
        this.tablespaceLoadFailed = true
        this.tablespaceErrorMessage = msg
        if (!options.silent && !alreadyToasted && this.$message) this.$message.error('表清单/表空间信息加载失败：' + msg)
      } else if (kind === 'relations') {
        this.relationsLoadFailed = true
        this.relationsErrorMessage = msg
        if (!options.silent && !alreadyToasted && this.$message) this.$message.error('血缘关系数据加载失败：' + msg)
      }
    },
    /**
     * 加载所有图数据
     * P0-3：三个后端请求由「串行 await」改为「并行 Promise.allSettled」，总耗时由 Σ 降为 max；
     * P0-4：任一失败不再静默 console.warn，改为置标记 + 可见提示，并在模板层区分「加载失败」与「暂无数据」；
     * P0-5：两个重接口显式传 HEAVY(60s) 超时，避免被 15s 默认超时提前 abort。
     * @returns {Promise<void>} 无返回值
     */
    async loadAllData() {
      if (this.localDataLoaded && Array.isArray(this.localNodes) && this.localNodes.length > 0) {
        return
      }
      this.localLoading = true
      // P0-4：每次进入加载先清空上一次的失败态，保证「重试」回到干净初始态
      this.resetLoadFailureFlags()
      // P0-3：加载期间先置 false，失败时保持 false，避免 keep-alive 切回被早退短路而永不重试
      this.localDataLoaded = false
      try {
        const { get, TIMEOUT } = await import('../utils/request')
        // ---- 三请求并行发出（P0-3）：各自成功/失败独立处理 ----
        const settled = await Promise.allSettled([
          // 接口1：表级业务元数据（分层/业务域）——全量拉取（pageSize 9999），大库下最易被 15s 提前 abort，
          // 故显式提档 HEAVY(60s)。tableMetaService.getList 不支持透传 axios config，
          // 此处直接调 get，URL/参数与 getList 完全一致（domainId/keyword/pageNum/sortField/sortOrder），
          // 返回值同样归一化，保持 { data, total } 结构不变。
          get('/table-meta/list', {
            domainId: '',
            keyword: '',
            pageNum: 1,
            pageSize: 9999,
            sortField: '',
            sortOrder: ''
          }, { timeout: TIMEOUT.HEAVY }).then(res => {
            if (res.success === false || res.success === 0) return { data: [], total: 0 }
            return normalizePage(res)
          }),
          // 接口2：真实物理表空间映射（重接口，P0-5 用 HEAVY 60s）
          get('/schema/tables-tablespaces', undefined, { timeout: TIMEOUT.HEAVY }),
          // 接口3：增强血缘关系（重接口，P0-5 用 HEAVY 60s；内部自带回退）
          this.fetchEnhancedRelations(TIMEOUT.HEAVY)
        ])
        const metaSettled = settled[0]
        const tspSettled = settled[1]
        const relSettled = settled[2]

        // ---- 1. 表级业务元数据（TABLE_BUSINESS_META）：仅补充分层 LAYER_TYPE 与业务域 DOMAIN_NAME ----
        let rawTables = []
        if (metaSettled.status === 'fulfilled') {
          const result = metaSettled.value || {}
          rawTables = result.data || []
          const tableMetaMap = {}
          rawTables.forEach(item => {
            tableMetaMap[item.tableName] = {
              layerType: item.layerType || '',
              domainName: item.domainName || ''
            }
          })
          this.tableMetaMap = tableMetaMap
        } else {
          this.tableMetaMap = {}
          this.reportLoadFailure('tableMeta', metaSettled.reason)
        }

        // ---- 2. 真实物理表空间映射（治理边界内 tableName -> tablespace，与元数据工作台 /schema/tree 同源 ALL_TABLES）----
        if (tspSettled.status === 'fulfilled') {
          const tspRes = tspSettled.value || {}
          const tableTablespaceMap = {}
          ;(tspRes.data || []).forEach(t => {
            if (t && t.tableName) tableTablespaceMap[t.tableName] = t.tablespace || ''
          })
          this.tableTablespaceMap = tableTablespaceMap
        } else {
          // P0-4/P1-3：表清单/表空间加载失败 → 置标记（不再静默），后续按 P1-3 降级渲染
          this.tableTablespaceMap = {}
          this.reportLoadFailure('tablespace', tspSettled.reason)
        }

        // ---- 3. 增强血缘关系（fetchEnhancedRelations 内部已处理失败/回退与标记）----
        let approvedRelations = []
        if (relSettled.status === 'fulfilled') {
          approvedRelations = relSettled.value || []
        } else {
          // 兜底：正常情况下 fetchEnhancedRelations 不会 reject
          approvedRelations = []
          this.reportLoadFailure('relations', relSettled.reason)
        }

        // 以真实物理表清单为节点唯一事实来源（与元数据工作台一致）。只用 ALL_TABLES 治理边界内
        // 真实存在的表，彻底杜绝 ODS_*/DWD_*/DIM_*/DWS_*/ADS_* 等逻辑演示表进入图节点及「默认表空间」。
        const realTableNames = Object.keys(this.tableTablespaceMap || {})
        const tables = realTableNames.length
          ? realTableNames.map(tn => ({
              tableName: tn,
              tablespace: this.tableTablespaceMap[tn] || '默认表空间',
              layerType: (this.tableMetaMap[tn] && this.tableMetaMap[tn].layerType) || '',
              domainName: (this.tableMetaMap[tn] && this.tableMetaMap[tn].domainName) || ''
            }))
          // 物理表映射接口异常时的兜底：退化为业务元数据表清单
          : rawTables.map(item => ({
              tableName: item.tableName,
              tablespace: '默认表空间',
              layerType: item.layerType || '',
              domainName: item.domainName || ''
            }))
        this.localAllTablesCache = tables

        // 业务域选项（仅取真实物理表对应的业务元数据，去重排序）
        const domainSet = new Set()
        tables.forEach(item => {
          if (item.domainName) domainSet.add(item.domainName)
        })
        this.domainOptions = Array.from(domainSet).sort()

        // 组装图结构（关系数据已在上方并行取得，不再二次请求）
        this.buildGraphFromRelations(approvedRelations)
        this.localDataLoaded = true
        this.localOptionVersion++
      } catch (e) {
        // P0-4：整体异常不再静默吞掉
        console.warn('[DataFlowMapView] loadAllData failed', e)
        this.reportLoadFailure('relations', e)
        // P0-3：失败时不置 true，保证切走再切回可重试
        this.localDataLoaded = false
      } finally {
        this.localLoading = false
      }
    },
    /**
     * P0-4：加载失败态「重试」按钮 —— 清空失败态并重新拉取全部数据
     * @returns {void}
     */
    onRetryLoad() {
      this.localDataLoaded = false
      this.localRawNodes = []
      this.localRawEdges = []
      this.localExpandedGroupKeys = []
      this.loadAllData()
    },
    /**
     * 拉取增强血缘关系数据（带失败回退 + 显式降级上报）。
     * P0-5：调用方可传 timeout（重接口用 HEAVY 60s）。
     * 该方法始终 resolve 为「关系数组」，不向外抛异常：
     *   - 增强接口成功 → 返回其 data
     *   - 增强接口失败 → 回退 relationService.getApprovedRelations()，并置 relationsDegraded 标记
     *   - 回退也失败 → 返回 []，并置 relationsLoadFailed 标记
     * @param {number} [timeout] - 请求超时（ms）
     * @returns {Promise<Array<Object>>} 关系数组
     */
    async fetchEnhancedRelations(timeout) {
      const { get } = await import('../utils/request')
      try {
        const res = await get('/lineage/approved-relations-enhanced', undefined, { timeout })
        return res.data || []
      } catch (e) {
        // P0-4：增强接口失败不再静默，回退到关系配置服务并给出可见降级提示
        const msg = this.extractErrorMessage(e)
        this.relationsErrorMessage = msg
        try {
          const relations = await relationService.getApprovedRelations()
          this.relationsDegraded = true
          if (!(e && e.__mockMode) && this.$message) {
            this.$message.warning('增强血缘关系接口加载失败，已回退到关系配置数据：' + msg)
          }
          return relations || []
        } catch (fallbackErr) {
          this.relationsLoadFailed = true
          if (!(e && e.__mockMode) && this.$message) {
            this.$message.error('血缘关系数据加载失败：' + msg)
          }
          return []
        }
      }
    },
    /**
     * 从关系数据构建图结构
     */
    buildGraphFromRelations(approvedRelations) {
      // 真实物理表白名单：仅保留两端均为治理边界内真实存在物理表的关系。
      // 关系配置（TABLE_RELATION_CONFIG）/物理外键中指向逻辑演示表的无效关系直接丢弃，
      // 使图节点与关系边的来源和元数据工作台完全一致，杜绝「默认表空间」脏数据。
      const realTableNames = new Set(Object.keys(this.tableTablespaceMap || {}))
      if (realTableNames.size > 0) {
        // 白名单正常：行为与改造前完全一致（仍然过滤）
        approvedRelations = (approvedRelations || []).filter(r =>
          realTableNames.has(r.parentTable) &&
          realTableNames.has(r.childTable)
        )
      } else {
        // P1-3：表清单/表空间加载失败（白名单为空）时降级为「不过滤」，
        // 直接展示后端返回的全部关系（页顶以警示条提示「未经白名单过滤」），
        // 避免「明确有数据却渲染空图 + 假称暂无数据」。后端返回的边本身即在治理范围内。
        approvedRelations = approvedRelations || []
      }
      // 真实物理表空间是唯一分组来源：表在治理物理表空间映射中存在则用真实表空间，
      // 否则归档到「默认表空间」，彻底丢弃关系配置中误存的分层/业务域值对表空间的污染。
      const tsOf = tn => (this.tableTablespaceMap && this.tableTablespaceMap[tn]) || '默认表空间'
      const tablespaceSet = new Set()
      approvedRelations.forEach(r => {
        tablespaceSet.add(tsOf(r.parentTable))
        tablespaceSet.add(tsOf(r.childTable))
      })
      const orphanTables = this.computeOrphanNodes(approvedRelations)
      orphanTables.forEach(t => {
        tablespaceSet.add(t.tablespace)
      })
      const sortedSpaces = Array.from(tablespaceSet).sort()
      const categories = sortedSpaces.map((ts, idx) => ({ name: ts, index: idx }))
      const categoryIndexMap = {}
      sortedSpaces.forEach((ts, idx) => { categoryIndexMap[ts] = idx })
      
      // 统计每张表作为主表被引用的次数（节点大小差异化）
      const parentRefCount = {}
      approvedRelations.forEach(r => {
        parentRefCount[r.parentTable] = (parentRefCount[r.parentTable] || 0) + 1
      })

      const nodeSet = new Set()
      const nodes = []
      // 从表级元数据映射取分层/业务域，补充关系数据缺失的信息
      const metaOf = tn => this.tableMetaMap[tn] || {}
      approvedRelations.forEach(r => {
        const pts = tsOf(r.parentTable)
        const cts = tsOf(r.childTable)
        if (!nodeSet.has(r.parentTable)) {
          nodeSet.add(r.parentTable)
          const pMeta = metaOf(r.parentTable)
          const refs = parentRefCount[r.parentTable] || 1
          nodes.push({ name: r.parentTable, category: categoryIndexMap[pts] || 0, tablespace: pts, isOrphan: false, parentRefCount: refs, symbolSize: 30 + Math.min(refs * 6, 40), layerType: r.parentLayerType || pMeta.layerType || '', domain: pMeta.domainName || '' })
        }
        if (!nodeSet.has(r.childTable)) {
          nodeSet.add(r.childTable)
          const cMeta = metaOf(r.childTable)
          const refs = parentRefCount[r.childTable] || 0
          nodes.push({ name: r.childTable, category: categoryIndexMap[cts] || 0, tablespace: cts, isOrphan: false, parentRefCount: refs, symbolSize: 30 + Math.min(refs * 6, 40), layerType: r.childLayerType || cMeta.layerType || '', domain: cMeta.domainName || '' })
        }
      })
      orphanTables.forEach(t => {
        if (!nodeSet.has(t.tableName)) {
          nodeSet.add(t.tableName)
          nodes.push({ name: t.tableName, category: categoryIndexMap[t.tablespace] || 0, tablespace: t.tablespace, isOrphan: true, symbolSize: 30, layerType: t.layerType || '', domain: t.domain || '' })
        }
      })

      // 合并同表对的多条关系为一条边，字段用；拼接
      const edgeMap = {}
      approvedRelations.forEach(r => {
        const key = `${r.parentTable}->${r.childTable}`
        if (!edgeMap[key]) {
          edgeMap[key] = { source: r.parentTable, target: r.childTable, parentColumns: [], childColumns: [], parentTablespace: tsOf(r.parentTable), childTablespace: tsOf(r.childTable), crossSpace: tsOf(r.parentTable) !== tsOf(r.childTable), count: 0, isVerified: r.isVerified, confidence: r.confidence, lastSampled: r.lastSampled, matchRate: r.matchRate }
        } else {
          // 合并：取最高置信度，任一已验证即标记已验证
          if (!edgeMap[key].isVerified && r.isVerified === 1) { edgeMap[key].isVerified = 1 }
          if (r.confidence != null && (edgeMap[key].confidence == null || r.confidence > edgeMap[key].confidence)) { edgeMap[key].confidence = r.confidence }
          if (r.lastSampled && (!edgeMap[key].lastSampled || r.lastSampled > edgeMap[key].lastSampled)) { edgeMap[key].lastSampled = r.lastSampled }
        }
        if (!edgeMap[key].parentColumns.includes(r.parentColumn)) { edgeMap[key].parentColumns.push(r.parentColumn) }
        if (!edgeMap[key].childColumns.includes(r.childColumn)) { edgeMap[key].childColumns.push(r.childColumn) }
        edgeMap[key].count++
      })
      const edges = Object.values(edgeMap).map(function(e) {
        var isVerified = e.isVerified === 1
        var conf = e.confidence != null ? e.confidence : 0.5
        var lineColor, lineWidth, lineType
        if (isVerified) {
          lineType = 'solid'
          lineWidth = 2
          if (conf >= 0.8) { lineColor = '#52c41a' }
          else if (conf >= 0.5) { lineColor = '#faad14' }
          else { lineColor = '#ff4d4f' }
        } else {
          lineType = 'dashed'
          lineWidth = 1
          lineColor = '#bfbfbf'
        }
        var epts = e.parentTablespace || '默认表空间'
        var ects = e.childTablespace || '默认表空间'
        return {
          source: e.source, target: e.target,
          parentColumn: e.parentColumns.join('；'), childColumn: e.childColumns.join('；'),
          parentTablespace: epts, childTablespace: ects,
          crossSpace: epts !== ects,
          verified: isVerified,
          confidence: conf,
          lastSampled: e.lastSampled || '',
          matchRate: e.matchRate,
          lineStyle: {
            type: lineType,
            width: lineWidth,
            color: lineColor,
            curveness: epts !== ects ? 0.3 : 0.1
          }
        }
      })

      this.localRawNodes = nodes
      this.localRawEdges = edges
      this.localCategories = categories
      // 更新数仓分层选项（来自图中节点，与业务元数据去重）
      const layerSet = new Set()
      nodes.forEach(n => { if (n.layerType) layerSet.add(n.layerType) })
      this.layerTypes = Array.from(layerSet).sort()
      // 表空间默认全选
      if (this.localSelectedTablespaces.length === 0) {
        this.localSelectedTablespaces = Array.from(tablespaceSet).sort()
      }
      // 触发聚类/渲染流水线（debounce，避免初始帧卡顿）
      this.scheduleRebuild()
    },
    /**
     * 计算候选真实节点：应用搜索/表空间/分层/业务域/跨空间/孤立节点所有筛选
     */
    computeCandidateNodes() {
      let list = Array.isArray(this.localRawNodes) ? this.localRawNodes.slice() : []
      const keyword = (this.localSearchKeyword || '').toLowerCase()
      const selectedCats = Array.isArray(this.localSelectedTablespaces) ? this.localSelectedTablespaces : []
      const catIndexByName = {}
      ;(this.localCategories || []).forEach(c => { catIndexByName[c.name] = c.index })
      const selectedCatIndices = selectedCats.length ? selectedCats.map(n => catIndexByName[n]) : []
      const layerArr = Array.isArray(this.localSelectedLayers) ? this.localSelectedLayers : []
      const domainArr = Array.isArray(this.localSelectedDomains) ? this.localSelectedDomains : []
      if (keyword) list = list.filter(n => (n.name || '').toLowerCase().includes(keyword))
      if (selectedCatIndices.length) list = list.filter(n => selectedCatIndices.includes(n.category))
      if (layerArr.length) list = list.filter(n => layerArr.includes(n.layerType))
      if (domainArr.length) list = list.filter(n => domainArr.includes(n.domain))
      if (this.localShowCrossSpaceOnly) {
        const t = new Set()
        ;(this.localRawEdges || []).forEach(e => { if (e.crossSpace) { t.add(e.source); t.add(e.target) } })
        list = list.filter(n => t.has(n.name))
      }
      if (!this.localShowOrphanNodes) {
        const conn = new Set()
        ;(this.localRawEdges || []).forEach(e => { conn.add(e.source); conn.add(e.target) })
        list = list.filter(n => !n.isOrphan || conn.has(n.name))
      }
      return list
    },
    /**
     * 计算候选真实边：仅保留两端均为候选节点的边
     */
    computeCandidateEdges(nodes) {
      const names = new Set(nodes.map(n => n.name))
      return (Array.isArray(this.localRawEdges) ? this.localRawEdges : []).filter(e =>
        names.has(e.source) && names.has(e.target)
      )
    },
    /**
     * 表空间筛选变化处理
     */
    onFilterTablespaces(selected) {
      this.localSelectedTablespaces = Array.isArray(selected) ? [...selected] : []
      this.scheduleRebuild()
    },
    /**
     * 数仓分层筛选变化处理
     */
    onFilterLayers(selected) {
      this.localSelectedLayers = Array.isArray(selected) ? [...selected] : []
      this.scheduleRebuild()
    },
    /**
     * 业务域筛选变化处理
     */
    onFilterDomains(selected) {
      this.localSelectedDomains = Array.isArray(selected) ? [...selected] : []
      this.scheduleRebuild()
    },
    /**
     * 聚类维度切换：重置已展开群并重建视图
     */
    onClusterModeChange(mode) {
      this.localClusterMode = mode || 'tablespace'
      this.localExpandedGroupKeys = []
      this.scheduleRebuild()
    },
    /**
     * 计算孤立节点
     */
    computeOrphanNodes(approvedRelations) {
      const tablesInRelation = new Set()
      approvedRelations.forEach(r => {
        tablesInRelation.add(r.parentTable)
        tablesInRelation.add(r.childTable)
      })
      const allTables = this.localAllTablesCache || []
      const result = []
      const seen = new Set()
      allTables.forEach(t => {
        if (seen.has(t.tableName)) return
        if (!tablesInRelation.has(t.tableName)) {
          seen.add(t.tableName)
          result.push({ tableName: t.tableName, tablespace: t.tablespace || '', layerType: t.layerType || '', domain: t.domainName || '' })
        }
      })
      return result
    },
    /**
     * debounce 调度器：所有交互（搜索/筛选/切换维度/展开）统一入口
     */
    scheduleRebuild() {
      clearTimeout(this.rebuildTimer)
      this.rebuildTimer = setTimeout(() => this.rebuildClusterAndGraphOption(), 160)
    },
    /**
     * 聚类/渲染流水线核心：候选集 → B聚类 + C展开保护 → 生成 option
     */
    rebuildClusterAndGraphOption() {
      const candidateNodes = this.computeCandidateNodes()
      const candidateEdges = this.computeCandidateEdges(candidateNodes)
      this.localCandidateRealCount = candidateNodes.length

      const mode = this.localClusterMode
      if (!mode || mode === 'none') {
        // 非聚类：直接渲染候选集合
        this.localNodes = candidateNodes
        this.localEdges = candidateEdges
        this.localClusterStats = this.defaultClusterStats()
        this.localGroupIndex = {}
        this.pushGraphOption(candidateNodes, candidateEdges)
        return
      }

      const view = buildClusterView(candidateNodes, candidateEdges, mode, this.localExpandedGroupKeys, this.EXPAND_LIMIT)
      this.localNodes = view.visibleNodes
      this.localEdges = view.visibleEdges
      this.localClusterStats = view.stats || this.defaultClusterStats()
      this.localGroupIndex = (view.stats && view.stats.groupIndex) || {}
      this.pushGraphOption(view.visibleNodes, view.visibleEdges)
    },
    /**
     * 默认聚类统计（非聚类路径兜底）
     */
    defaultClusterStats() {
      const c = this.localCandidateRealCount || 0
      const t = computePerformanceTier(c)
      return { tier: t.tier, tierLabel: t.label, groupCount: 0, expandedGroupCount: 0, visibleRealNodeCount: c, capacityUsedPct: Math.min(100, Math.round(c / this.EXPAND_LIMIT * 100)), limit: this.EXPAND_LIMIT }
    },
    /**
     * 将可见节点/边生成 ECharts option 并推进版本号（不传 filteredNodeIds，全部展示）
     */
    pushGraphOption(visibleNodes, visibleEdges) {
      const categoryIndexMap = {}
      ;(this.localCategories || []).forEach(c => { categoryIndexMap[c.name] = c.index })
      const newOption = buildGraphOption(visibleNodes, visibleEdges, this.localCategories || [], {
        tablespaceColors: TABLESPACE_COLORS,
        categoryIndexMap,
        searchKeyword: this.localSearchKeyword,
        highlightedNode: this.localHighlightedNode
      })
      this.localGraphOption = deepClonePlain(newOption, true)
      this.localOptionVersion++
    },
    /**
     * 处理搜索事件
     */
    onSearch(keyword) {
      this.localSearchKeyword = keyword || ''
      this.scheduleRebuild()
    },
    /**
     * 处理跨空间显示切换事件
     */
    onToggleCrossSpace(flag) {
      this.localShowCrossSpaceOnly = flag
      this.scheduleRebuild()
    },
    /**
     * 处理孤立节点显示切换事件
     */
    onToggleOrphan(flag) {
      this.localShowOrphanNodes = flag
      this.scheduleRebuild()
    },
    /**
     * 群节点双击展开/折叠（C 方案：150 节点上限预检）
     */
    handleGroupToggle(groupKey, action) {
      if (!groupKey) return
      const isExpanded = this.localExpandedGroupKeys.includes(groupKey)
      if (!isExpanded) {
        const gi = this.localGroupIndex ? this.localGroupIndex[groupKey] : null
        const memberCount = (gi && gi.members) ? gi.members.length : 0
        const curVisible = (this.localClusterStats && this.localClusterStats.visibleRealNodeCount) || 0
        if (curVisible + memberCount > this.EXPAND_LIMIT) {
          if (this.$message) this.$message.warning(`展开该群将超出单屏 ${this.EXPAND_LIMIT} 节点上限（当前可见 ${curVisible}），请先收起其他群`)
          return
        }
      }
      const set = new Set(this.localExpandedGroupKeys)
      if (isExpanded) set.delete(groupKey)
      else set.add(groupKey)
      this.localExpandedGroupKeys = Array.from(set)
      this.scheduleRebuild()
    },
    /**
     * 统计面板动作：折叠全部 / 一键展开
     */
    handleStatsPanelAction(action) {
      if (action === 'collapse-all') {
        this.localExpandedGroupKeys = []
      } else if (action === 'expand-all') {
        if ((this.localCandidateRealCount || 0) > this.EXPAND_LIMIT) {
          if (this.$message) this.$message.warning('全量展开将超出上限，请按群手动展开')
          return
        }
        this.localExpandedGroupKeys = Object.keys(this.localGroupIndex || {})
      }
      this.scheduleRebuild()
    },
    /**
     * 处理节点点击事件
     * @param {Object} nodeData - 节点数据对象
     * @returns {void} 无返回值
     */
    onNodeClick(nodeData) {
      // 群虚节点不可跳转（展开/折叠走 group-toggle 双击）
      if (nodeData && nodeData.isGroup) return
      this.$emit('navigate', {
        path: 'lineage-analysis',
        params: { tableName: nodeData.name, tablespace: nodeData.tablespace || '', direction: 'downstream' }
      })
    },
    /**
     * 处理边悬停事件
     * @param {Object} edgeData - 边数据对象
     * @returns {void} 无返回值
     */
    onEdgeHover(edgeData) {
    }
  }
}
</script>
<style lang="less">
@import '../styles/variables.less';

.dataflow-view {
  padding: @content-padding;
  background: @bg-color-page;
  min-height: 100vh;
}
.dataflow-header {
  margin-bottom: @space-lg;
}
.layer-filter {
  display: inline-flex;
  align-items: center;
  margin-top: 8px;
  .filter-label {
    font-size: 13px;
    color: #595959;
    margin-right: 6px;
    white-space: nowrap;
  }
}
.dataflow-graph-container {
  height: calc(100vh - 240px);
  min-height: 400px;
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-sm;
  padding: @space-sm;
}
// P0-4：降级警示条（表清单/元数据降级时置顶显示，不遮挡图）
.dataflow-degrade-alert {
  margin-bottom: 8px;
}
// P0-4：加载失败态（与「暂无数据」明确区分）
.dataflow-error-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: @space-lg;
}
.dataflow-error-retry {
  margin-top: 16px;
}
</style>
