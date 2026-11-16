<!--
  数据血缘分析视图组件
  功能：提供数据表血缘关系分析功能，支持上下游追踪、影响范围统计、逐级路径展示等
-->
<template>
<!-- 血缘分析主容器 -->
<div class="lineage-view">
  <!-- 页面标题栏 --><!-- 控制面板区域：提供分析参数配置 -->
  <div class="lineage-controls">
    <!-- 控制行：表空间选择、起始表选择、方向、深度、字段级开关、执行按钮 -->
    <div class="control-row">
      <span class="control-label">表空间：</span>
      <!-- 表空间选择下拉框（先选表空间，再选该表空间下的表） -->
      <a-select
        v-model="localStartTablespace"
        placeholder="选择表空间"
        style="width: 180px;"
        allow-clear
        @change="onTablespaceChange"
        >
        <a-select-option v-for="ts in localTablespaces" :key="ts" :value="ts">
        {{ ts }}
      </a-select-option>
    </a-select>
    <a-divider type="vertical" />
    <span class="control-label">起始表：</span>
    <!-- 起始表选择下拉框（远程搜索，输入≥2字符才触发；选了表空间后只显示该表空间下的表） -->
    <a-select
      v-model="localStartTable"
      show-search
      :placeholder="localStartTablespace ? '输入表名搜索（仅 ' + localStartTablespace + ' 表空间）' : '输入表名搜索（至少2个字符）'"
      style="width: 280px;"
      :filter-option="false"
      :not-found-content="localSearching ? undefined : null"
      @search="onSearchTable"
      @change="onTableChange"
      >
      <a-select-option v-for="t in localSearchResults" :key="t.tableName" :value="t.tableName">
      {{ t.tableName }}
    </a-select-option>
  </a-select>
  <a-divider type="vertical" />
  <span class="control-label">方向：</span>
  <!-- 分析方向选择：下游追踪/上游溯源 -->
  <a-radio-group v-model="localDirection" @change="onDirectionChange">
    <a-radio-button value="downstream">下游追踪</a-radio-button>
  <a-radio-button value="upstream">上游溯源</a-radio-button>
</a-radio-group>
<a-divider type="vertical" />
<span class="control-label">深度：</span>
<!-- 分析深度滑块 -->
<a-slider v-model="localMaxDepth" :min="1" :max="10" style="width: 120px;" @change="onDepthChange" />
  <span class="depth-value">{{ localMaxDepth }}</span>
  <a-divider type="vertical" />
  <!-- 字段级详情开关 -->
  <a-checkbox v-model="localShowColumnLevel" @change="onColumnLevelChange">字段级详情</a-checkbox>
<a-divider type="vertical" />
<!-- 数仓分层筛选：按来源表或目标表的分层过滤路径列表 -->
<span class="control-label">数仓分层：</span>
<a-select
  v-model="localLayerFilter"
  style="width: 140px;"
  placeholder="按分层过滤"
  allow-clear
  @change="onLayerFilterChange"
  >
  <a-select-option value="">全部分层</a-select-option>
<a-select-option v-for="lt in localLayerTypes" :key="lt" :value="lt">
<a-tag :color="getLayerColor(lt)" size="small">{{ lt }}</a-tag>
</a-select-option>
</a-select>
<a-divider type="vertical" />
<!-- 执行分析按钮 -->
<a-button type="primary" :loading="localLoading" @click="onRunAnalysis">
  执行分析
</a-button>
</div>
</div>

<!-- 分析结果内容区域：数据加载后显示 -->
<div class="lineage-content" v-if="localDataLoaded">
  <!-- 左侧面板：血缘树展示 -->
  <div class="lineage-left-panel">
    <div class="panel-header">
      <a-icon type="apartment" class="panel-icon" />
      <span>血缘树</span>
    </div>
    <!-- 血缘树组件 -->
    <LineageTreePanel :tree-data="localLineageTree" :loading="localLoading" @node-click="onTreeNodeClick" />
    </div>

    <!-- 右侧面板：影响范围统计和路径列表 -->
    <div class="lineage-right-panel">
      <!-- 影响范围统计区域 -->
      <div class="lineage-impact-section">
        <div class="panel-header">
          <a-icon type="bar-chart" class="panel-icon" />
          <span>影响范围统计</span>
        </div>
        <!-- 影响范围统计表组件 -->
        <LineageImpactTable :stats="localImpactStats" />
        </div>
        <!-- 逐级路径列表区域 -->
        <div class="lineage-path-section">
          <div class="panel-header">
            <a-icon type="branches" class="panel-icon" />
            <span>逐级路径列表</span>
          </div>
          <!-- 血缘路径列表组件 -->
          <LineagePathList :paths="localFormattedPaths" :show-column-level="localShowColumnLevel" :direction="localDirection" />
          </div>
        </div>
      </div>

      <!-- 空状态提示：未执行分析时显示 -->
      <div class="lineage-empty" v-else>
        <a-empty description="请选择起始表并执行分析" />
        </div>
      </div>
</template>
<script>
// 导入请求工具函数
import lineageService from '../data/lineageService'
// 导入表结构数据服务
import schemaService from '../data/schemaService'
// 导入血缘算法工具函数
import { flattenLineagePaths, buildLineageTreeFromNodes } from '../utils/lineage-algorithm'
// 导入血缘树面板组件
import LineageTreePanel from '../components/LineageTreePanel.vue'
// 导入影响范围统计表组件
import LineageImpactTable from '../components/LineageImpactTable.vue'
// 导入血缘路径列表组件
import LineagePathList from '../components/LineagePathList.vue'

export default {
  name: 'LineageAnalysisView',
  components: { LineageTreePanel, LineageImpactTable, LineagePathList },
  // 接收父组件（DbMonitorIndex）透传的页面参数（流向地图节点点击跳转等场景）
  props: {
    pageParams: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      localStartTable: '',
      localStartTablespace: '',
      localDirection: 'downstream',
      localMaxDepth: 3,
      localShowColumnLevel: false,
      localLineageTree: [],
      localImpactStats: {},
      localFormattedPaths: [],
      // 全量格式化路径（分层筛选前的原始数据）
      localAllFormattedPaths: [],
      // 数仓分层筛选值（空串=全部）
      localLayerFilter: '',
      // 当前路径中出现的分层类型集合（ODS/DWD/DWS/ADS）
      localLayerTypes: [],
      localLoading: false,
      localDataLoaded: false,
      localSearchResults: [],
      localSearching: false,
      // 表空间列表（与 SchemaBrowser 同源，由 mock 加载器注入）
      localTablespaces: [],
      // 表空间→表列表映射（用于二级联动，由 mock 加载器注入）
      localTablesForSpace: {}
    }
  },
  mounted() {
    try {
      // 优先从 DbMonitorIndex 透传的 pageParams 读取（流向地图节点点击等场景）
      const params = (this.pageParams && Object.keys(this.pageParams).length > 0)
        ? this.pageParams
        : ((this.$route && this.$route.query) ? this.$route.query : {} || {})
      if (params.tableName) {
        this.localStartTable = params.tableName
        if (params.tablespace) {
          this.localStartTablespace = params.tablespace
        }
        if (params.direction) {
          this.localDirection = params.direction
        }
        this.runAnalysisAndSync()
      }
      this.loadRealFilterData()
    } catch (e) {
      console.error('[LineageView] 初始化失败:', e)
    }
  },
  methods: {
    /**
     * 真实模式下从后端加载表空间列表
     * 表列表改为按表空间按需加载（不再全量拉取 getAllTables）
     */
    async loadRealFilterData() {
      try {
        const tablespaces = await schemaService.getTablespaces()
        this.localTablespaces = Array.isArray(tablespaces) ? tablespaces : []
      } catch (e) {
        console.error('[LineageView] 加载表空间列表失败', e)
      }
    },

    /**
     * 按表空间按需加载表列表（轻量端点，替代全量 getAllTables 本地过滤）
     * mock 模式直接复用 mock 注入的表空间→表映射
     * @param {string} tablespace - 表空间名
     */
    async loadTablesForTablespace(tablespace) {
      if (!tablespace) {
        this.localSearchResults = []
        return
      }
      try {
        const list = await schemaService.getTableNames(tablespace)
        this.localSearchResults = (list || []).map(t => ({
          tableName: t.tableName,
          tablespace: t.tablespace || tablespace
        }))
      } catch (e) {
        console.warn('[LineageView] getTableNames failed', e)
        this.localSearchResults = []
      }
    },

    /**
     * 远程搜索表名（输入≥2字符时触发，限定在当前表空间内）
     * @param {string} value - 搜索关键词
     */
    async onSearchTable(value) {
      if (!value || value.length < 2) {
        // 清空搜索时回退到当前表空间下的表列表
        if (this.localStartTablespace) {
          this.loadTablesForTablespace(this.localStartTablespace)
        } else {
          this.localSearchResults = []
        }
        return
      }
      this.localSearching = true
      try {
        this.localSearchResults = await schemaService.searchTables(value, this.localStartTablespace)
      } catch (e) {
        console.warn('[LineageView] searchTables failed', e)
        this.localSearchResults = []
      } finally {
        this.localSearching = false
      }
    },

    async fetchLineage() {
      if (!this.localStartTable) return []
      try {
        const nodes = await lineageService.getLineage(
          this.localStartTable,
          this.localDirection,
          this.localMaxDepth,
          this.localStartTablespace
        )
        return buildLineageTreeFromNodes(nodes || [], this.localStartTable)
      } catch (e) {
        console.error('[LineageView] fetchLineage failed', e)
      }
      return []
    },

    async fetchPaths() {
      if (!this.localStartTable) return []
      try {
        const paths = await lineageService.getPaths(
          this.localStartTable,
          this.localDirection,
          this.localMaxDepth
        )
        return paths || []
      } catch (e) {
        console.error('[LineageView] fetchPaths failed', e)
      }
      return []
    },

    async fetchStats() {
      if (!this.localStartTable) return {}
      try {
        const stats = await lineageService.getStats(
          this.localStartTable,
          this.localDirection,
          this.localMaxDepth,
          this.localStartTablespace
        )
        return stats || {}
      } catch (e) {
        console.error('[LineageView] fetchStats failed', e)
      }
      return {}
    },

    async runAnalysisAndSync() {
      if (!this.localStartTable) {
        this.$message.warning('请先选择起始表')
        return
      }
      this.localLoading = true
      try {
        const [lineageTree, pathList, impactStats] = await Promise.all([
          this.fetchLineage(),
          this.fetchPaths(),
          this.fetchStats()
        ])
        this.localLineageTree = lineageTree
        this.localImpactStats = impactStats
        const plainPathList = Array.isArray(pathList)
          ? pathList.map(p => ({
            fromTable: p.fromTable || '',
            fromColumn: p.fromColumn || '',
            toTable: p.toTable || '',
            toColumn: p.toColumn || '',
            depth: p.depth || 0,
            fromTablespace: p.fromTablespace || '',
            toTablespace: p.toTablespace || '',
            isCrossSpace: p.isCrossSpace || false,
            isCycle: p.isCycle || false,
            fromLayerType: p.fromLayerType || '',
            toLayerType: p.toLayerType || ''
          }))
          : []
        const formatted = flattenLineagePaths(plainPathList)
        const allPaths = formatted.map(p => ({
          id: p.id,
          fromTable: p.fromTable || '',
          fromColumn: p.fromColumn || '',
          toTable: p.toTable || '',
          toColumn: p.toColumn || '',
          depth: p.depth || 0,
          fromTablespace: p.fromTablespace || '',
          toTablespace: p.toTablespace || '',
          isCrossSpace: p.isCrossSpace || false,
          isCycle: p.isCycle || false,
          fromLayerType: p.fromLayerType || '',
          toLayerType: p.toLayerType || ''
        }))
        // 保存原始全量路径，并收集分层类型集合
        this.localAllFormattedPaths = allPaths
        const layerSet = new Set()
        allPaths.forEach(p => {
          if (p.fromLayerType) layerSet.add(p.fromLayerType)
          if (p.toLayerType) layerSet.add(p.toLayerType)
        })
        this.localLayerTypes = Array.from(layerSet).sort()
        // 重置筛选并应用（新分析结果默认展示全部）
        this.localLayerFilter = ''
        this.applyLayerFilter()
        this.localDataLoaded = true
      } catch (e) {
        console.error('[LineageView] runAnalysisAndSync failed', e)
      } finally {
        this.localLoading = false
      }
    },

    onTableChange(value) {
      this.localStartTable = value
      const table = this.localSearchResults.find(t => t.tableName === value)
      if (table) {
        this.localStartTablespace = table.tablespace
      }
    },

    /**
     * 表空间切换处理：清空起始表和搜索结果，实现表空间→表二级联动
     * 选择表空间后，按需加载该表空间下的表列表
     * @returns {void} 无返回值
     */
    onTablespaceChange() {
      this.localStartTable = ''
      this.localSearchResults = []
      // 如果选了表空间，按需加载该表空间下的所有表
      if (this.localStartTablespace) {
        this.loadTablesForTablespace(this.localStartTablespace)
      }
    },

    onDirectionChange(e) {
      this.localDirection = e.target.value
    },

    onDepthChange(value) {
      this.localMaxDepth = value
    },

    onColumnLevelChange(e) {
      this.localShowColumnLevel = e.target.checked
    },

    /**
     * 分层筛选变化处理：重新应用筛选到路径列表
     */
    onLayerFilterChange() {
      this.applyLayerFilter()
    },

    /**
     * 应用数仓分层筛选到 localFormattedPaths
     * 筛选规则：路径的来源表或目标表分层任一命中筛选值即保留
     */
    applyLayerFilter() {
      if (!this.localLayerFilter) {
        this.localFormattedPaths = this.localAllFormattedPaths
        return
      }
      const lt = this.localLayerFilter
      this.localFormattedPaths = this.localAllFormattedPaths.filter(p =>
        p.fromLayerType === lt || p.toLayerType === lt
      )
    },

    /**
     * 获取数仓分层对应的标签颜色
     * @param {string} layerType - 分层标识（ODS/DWD/DWS/DIM/ADS）
     * @returns {string} 标签颜色
     */
    getLayerColor(layerType) {
      const map = { ODS: 'blue', DWD: 'cyan', DWS: 'purple', DIM: 'geekblue', ADS: 'orange' }
      return map[layerType] || 'default'
    },

    onRunAnalysis() {
      this.runAnalysisAndSync()
    },

    onTreeNodeClick(nodeData) {
    }
  }
}
</script>
<style lang="less">
@import '../styles/variables.less';
.lineage-view {
  padding: @content-padding;
  background: @bg-color-page;
  min-height: 100vh;
}
.lineage-controls {
  background: #fff;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-1;
  padding: 12px 16px;
  margin-bottom: 16px;
}
.control-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.control-label {
  font-size: 13px;
  color: @text-color-secondary;
  white-space: nowrap;
}
.depth-value {
  font-size: 14px;
  font-weight: 600;
  color: @primary-color;
  margin-left: 4px;
}
.lineage-content {
  display: flex;
  gap: 16px;
}
.lineage-left-panel {
  width: 300px;
  background: #fff;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-1;
  min-height: 400px;
}
.lineage-right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.lineage-impact-section,
.lineage-path-section {
  background: #fff;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-1;
}
.lineage-empty {
  padding: 48px 0;
  text-align: center;
}
</style>
