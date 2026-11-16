<template>
  <div class="table-growth-view"><a-tabs v-model="activeTab" class="growth-tabs">
      <!-- Tab 1: 高增长预警 -->
      <a-tab-pane key="highGrowth" tab="高增长预警">
        <a-card size="small" class="content-card">
          <vxe-table :data="pagedHighList" size="small" width="100%" class="high-growth-table">
            <vxe-column field="tableName" title="表名" min-width="140" />
            <vxe-column field="tablespace" title="表空间" width="110" />
            <vxe-column field="layerType" title="数仓分层" width="90">
              <template #default="{ row }">
                <a-tag :color="layerColor(row.layerType)" size="small">{{ row.layerType || '--' }}</a-tag>
              </template>
            </vxe-column>
            <vxe-column field="currentRows" title="当前数据量" width="130" />
            <vxe-column field="previousRows" title="上周数据量" width="130" />
            <vxe-column field="growthRate" title="增长率" width="120">
              <template #default="{ row }">
                <a-tag :color="row.growthRate >= 30 ? 'red' : row.growthRate >= 10 ? 'orange' : 'blue'">{{ row.growthRate }}%</a-tag>
              </template>
            </vxe-column>
            <vxe-column field="gateStatus" title="质量门禁" width="90">
              <template #default="{ row }">
                <span v-if="row.gateStatus === 'PASS'" class="gate-pass"><a-icon type="check-circle" /> 通过</span>
                <span v-else-if="row.gateStatus === 'FAIL'" class="gate-fail"><a-icon type="close-circle" /> 阻断</span>
                <span v-else class="gate-na">--</span>
              </template>
            </vxe-column>
          </vxe-table>
          <a-pagination
            :current="pageNum" :page-size="pageSize" :total="highList.length"
            :page-size-options="['5', '10', '20', '50']" :show-size-changer="true" :show-quick-jumper="true"
            :show-total="(total, range) => `共 ${total} 条`"
            @change="onPageChange" @showSizeChange="onSizeChange"
            style="margin-top: 12px; text-align: right;"
          />
        </a-card>
      </a-tab-pane>

      <!-- Tab 2: 分层汇总 V5.3 P0 新增 -->
      <a-tab-pane key="layerSummary" tab="分层汇总">
        <!-- 分层统计卡片 -->
        <a-row :gutter="16" class="layer-cards-row">
          <a-col :span="6" v-for="l in layerStats" :key="l.name">
            <a-card :bordered="false" class="layer-stat-card" :class="'layer-' + l.key">
              <div class="layer-card-header">
                <a-tag :color="layerColor(l.key)" size="small">{{ l.key }}</a-tag>
                <span class="layer-card-label">{{ l.label }}</span>
              </div>
              <div class="layer-card-body">
                <div class="layer-metric">
                  <span class="layer-num">{{ l.tableCount }}</span>
                  <span class="layer-unit">张表</span>
                </div>
                <div class="layer-metric">
                  <span class="layer-num">{{ l.totalRows }}</span>
                  <span class="layer-unit">万行</span>
                </div>
              </div>
              <div class="layer-card-footer">
                <span :class="l.growthRate > 10 ? 'trend-up' : 'trend-stable'">
                  <a-icon :type="l.growthRate > 10 ? 'arrow-up' : 'minus'" /> 增长率 {{ l.growthRate }}%
                </span>
                <span v-if="l.gatePassRate != null" class="gate-rate" :style="{ color: l.gatePassRate >= 90 ? '#059669' : '#F59E0B' }">
                  门禁 {{ l.gatePassRate }}%
                </span>
              </div>
            </a-card>
          </a-col>
        </a-row>

        <!-- 分层趋势图 + 占比饼图 -->
        <a-row :gutter="16" style="margin-top: 16px;">
          <a-col :span="14">
            <a-card title="分层数据量趋势（近30天）" size="small" class="chart-card">
              <div ref="layerTrendRef" class="layer-trend-chart"></div>
            </a-card>
          </a-col>
          <a-col :span="10">
            <a-card title="各层数据量占比" size="small" class="chart-card">
              <div ref="layerPieRef" class="layer-pie-chart"></div>
            </a-card>
          </a-col>
        </a-row>
      </a-tab-pane>

      <!-- Tab 3: 趋势查看（保留原有） -->
      <a-tab-pane key="trend" tab="单表趋势">
        <a-card size="small" class="content-card">
          <a-row :gutter="16">
            <a-col :span="8">
              <div class="tree-panel">
                <a-input-search v-model="searchKeyword" placeholder="搜索表名" allow-clear class="tree-search" @change="debouncedSearch" />
                <a-tree :tree-data="filteredTableTree" :selected-keys="selectedKeys" :expanded-keys="expandedKeys" @expand="onTreeExpand" @select="onTableSelect" class="schema-tree">
                  <template #title="nodeData">
                    <span v-if="!nodeData.isLeaf" class="tree-node-tablespace"><a-icon type="database" style="color: #8c8c8c;" />{{ nodeData.title }}</span>
                    <span v-else class="tree-node-table">
                      <span style="color: #1E293B; font-weight: 500;">{{ nodeData.tableName }}</span>
                      <span style="color: #94A3B8; font-size: 12px; margin-left: 6px;">({{ nodeData.tablespace }})</span>
                    </span>
                  </template>
                </a-tree>
              </div>
            </a-col>
            <a-col :span="16">
              <div class="detail-panel">
                <div v-if="selectedTable" class="detail-header">
                  <a-icon type="line-chart" /><span class="table-name">{{ selectedTable }}</span>
                  <a-tag color="blue">{{ tablespaceOfSelected }}</a-tag>
                  <a-tag v-if="currentGrowth" :color="currentGrowth >= 30 ? 'red' : currentGrowth >= 10 ? 'orange' : 'green'" style="margin-left: 8px;">周增长 {{ currentGrowth }}%</a-tag>
                </div>
                <div ref="trendChartRef" v-if="trendList.length > 0" class="trend-chart"></div>
                <a-empty v-else description="请从左侧选择一张表查看数据变化趋势" />
              </div>
            </a-col>
          </a-row>
        </a-card>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>
<script>
import { get, post } from '../utils/request'
import * as echarts from 'echarts'

function debounce(func, wait) {
  var timeout
  return function() {
    var ctx = this
    var args = arguments
    clearTimeout(timeout)
    timeout = setTimeout(function() { func.apply(ctx, args) }, wait)
  }
}

export default {
  name: 'TableGrowthView',
  components: {},
  data: function() {
    return {
      highList: [],
      loading: false,
      collecting: false,
      latest: {},
      staleReminder: false,
      selectedTable: '',
      selectedKeys: [],
      expandedKeys: [],
      trendList: [],
      originalTableTree: [],
      searchKeyword: '',
      debouncedSearch: null,
      timer: null,
      trendChart: null,
      trendResizeObserver: null,
      __useMock: false,
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      activeTab: 'highGrowth',
      layerStats: [],
      layerTrend: [],
      layerChart: null,
      layerPieChart: null,
      layerTrendResizeObserver: null,
      layerPieResizeObserver: null
    }
  },
  created: function() {
    this.debouncedSearch = debounce(function() {}, 300)
  },
  computed: {
    filteredTableTree: function() {
      if (!this.searchKeyword) return this.originalTableTree
      var lowerKey = this.searchKeyword.toLowerCase()
      return this.originalTableTree
        .map(function(node) {
          var children = (node.children || []).filter(function(child) {
            return child.title.toLowerCase().includes(lowerKey)
          })
          return { ...node, children: children }
        })
        .filter(function(node) { return node.children && node.children.length })
    },
    tablespaceOfSelected: function() {
      for (var i = 0; i < this.originalTableTree.length; i++) {
        var ts = this.originalTableTree[i]
        for (var j = 0; j < (ts.children || []).length; j++) {
          var child = ts.children[j]
          if (child.tableName === this.selectedTable) return child.tablespace
        }
      }
      return ''
    },
    currentGrowth: function() {
      var found = this.highList.find(function(h) { return h.tableName === this.selectedTable }.bind(this))
      return found ? found.growthRate : null
    },
    /**
     * 当前页展示的高增长预警列表
     */
    pagedHighList: function() {
      var startIdx = (this.pageNum - 1) * this.pageSize
      return this.highList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted: function() {
    this.loadData()
    var self = this
    this.timer = setInterval(function() { self.checkStale() }, 30 * 60 * 1000)
    this.$nextTick(function() { self.initTrendChart() })
  },
  beforeDestroy: function() {
    if (this.timer) { clearInterval(this.timer); this.timer = null }
    if (this.trendResizeObserver) { this.trendResizeObserver.disconnect(); this.trendResizeObserver = null }
    if (this.trendChart) { this.trendChart.dispose(); this.trendChart = null }
    this.disposeLayerCharts()
  },
  watch: {
    trendList: { deep: true, handler: function() { this.renderTrendChart() } },
    activeTab: function(val) {
      if (val === 'layerSummary') {
        var self = this
        this.$nextTick(function() { self.initLayerCharts() })
      }
      if (val === 'trend') {
        var self = this
        this.$nextTick(function() { self.initTrendChart() })
      }
    }
  },
  methods: {
    /**
     * 分页页码变化
     */
    onPageChange: function(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange: function(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    loadData: function() {
      if (this.__useMock) return
      var self = this
      self.loading = true
      Promise.all([
        get('/growth/latest'),
        get('/growth/high-growth', { threshold: 10, limit: 20 })
      ]).then(function(results) {
        self.latest = results[0].data || {}
        self.highList = results[1].data || []
        self.checkStale()
      }).finally(function() { self.loading = false })
    },
    doCollect: function() {
      var self = this
      self.collecting = true
      post('/growth/collect', { operator: localStorage.getItem('userId') || 'SYSTEM' }).then(function() {
        self.loadData()
        self.staleReminder = false
      }).finally(function() { self.collecting = false })
    },
    onTreeExpand: function(expandedKeys) {
      this.expandedKeys = expandedKeys
    },
    onTableSelect: function(selectedKeys) {
      if (!selectedKeys.length) return
      var key = selectedKeys[0]
      if (key.indexOf('::') > -1) {
        var parts = key.split('::')
        var tableName = parts[1]
        this.selectedTable = tableName
        this.selectedKeys = selectedKeys
        this.loadTrend(tableName)
      }
    },
    loadTrend: function(tableName) {
      if (!tableName) return
      if (this.__useMock) {
        var baseRows = {
          'FLIGHT_RECORD': 1000000, 'FLIGHT_ROUTE': 80000,
          'ENGINE_TELEMETRY': 40000000, 'ENGINE_OVERHAUL': 120000,
          'MAINTENANCE_LOG': 500000, 'PART_INVENTORY': 350000,
          'QUALITY_INSPECTION': 200000, 'PILOT_TRAINING': 45000,
          'COST_CENTER': 30000, 'STAFF_CERTIFICATION': 15000
        }
        var base = baseRows[tableName] || 500000
        this.trendList = Array.from({ length: 14 }, function(_, i) {
          return {
            snapshotDate: '2026-07-' + String(13 + i).padStart(2, '0'),
            numRows: Math.floor(base + i * base * 0.015 + Math.random() * base * 0.005)
          }
        })
        return
      }
      var self = this
      get('/growth/trend', { tableName: tableName, limit: 12 }).then(function(r) {
        self.trendList = r.data || []
      })
    },
    checkStale: function() {
      if (!this.latest.snapshotTime) return
      var last = new Date(this.latest.snapshotTime.replace(/-/g, '/'))
      var now = new Date()
      var diffDays = (now - last) / (1000 * 60 * 60 * 24)
      this.staleReminder = diffDays > 7
    },
    initTrendChart: function() {
      if (!this.$refs.trendChartRef) return
      this.trendChart = echarts.init(this.$refs.trendChartRef)
      var self = this
      this.trendResizeObserver = new ResizeObserver(function() {
        if (self.trendChart) self.trendChart.resize()
      })
      this.trendResizeObserver.observe(this.$refs.trendChartRef)
      this.renderTrendChart()
    },
    renderTrendChart: function() {
      if (!this.trendChart || !this.trendList.length) return
      var dates = this.trendList.map(function(d) { return d.snapshotDate })
      var rows = this.trendList.map(function(d) { return d.numRows })
      this.trendChart.setOption({
        tooltip: { trigger: 'axis', formatter: function(params) {
          var p = params[0]
          return p.axisValue + '<br/>数据量：' + p.value.toLocaleString() + ' 行'
        }},
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: { type: 'category', data: dates, boundaryGap: false, axisLabel: { fontSize: 11, color: '#64748B' } },
        yAxis: { type: 'value', axisLabel: { fontSize: 11, color: '#64748B', formatter: function(v) {
          if (v >= 10000000) return (v / 10000000).toFixed(1) + '千万'
          if (v >= 10000) return (v / 10000).toFixed(0) + '万'
          return v
        }}},
        series: [{
          type: 'line',
          data: rows,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: '#2563EB', width: 2 },
          itemStyle: { color: '#2563EB' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(37, 99, 235, 0.35)' },
            { offset: 1, color: 'rgba(37, 99, 235, 0.05)' }
          ])}
        }]
      }, true)
    },
    layerColor: function(layer) {
      var map = { ODS: '#F59E0B', DWD: '#2563EB', DWS: '#8B5CF6', ADS: '#059669' }
      return map[layer] || '#94A3B8'
    },
    initLayerCharts: function() {
      var self = this
      if (this.$refs.layerTrendRef) {
        this.layerChart = echarts.init(this.$refs.layerTrendRef)
        this.layerTrendResizeObserver = new ResizeObserver(function() { if (self.layerChart) self.layerChart.resize() })
        this.layerTrendResizeObserver.observe(this.$refs.layerTrendRef)
      }
      if (this.$refs.layerPieRef) {
        this.layerPieChart = echarts.init(this.$refs.layerPieRef)
        this.layerPieResizeObserver = new ResizeObserver(function() { if (self.layerPieChart) self.layerPieChart.resize() })
        this.layerPieResizeObserver.observe(this.$refs.layerPieRef)
      }
      this.renderLayerCharts()
    },
    renderLayerCharts: function() {
      // 分层趋势图
      if (this.layerChart && this.layerTrend.length) {
        var layers = ['ODS', 'DWD', 'DWS', 'ADS']
        var colors = { ODS: '#F59E0B', DWD: '#2563EB', DWS: '#8B5CF6', ADS: '#059669' }
        var dates = this.layerTrend[0] ? this.layerTrend[0].data.map(function(d) { return d.date }) : []
        var series = this.layerTrend.map(function(l) {
          return {
            name: l.layer, type: 'line', data: l.data.map(function(d) { return d.rows }), smooth: true, symbol: 'circle', symbolSize: 4,
            lineStyle: { color: colors[l.layer] || '#94A3B8', width: 2 },
            itemStyle: { color: colors[l.layer] || '#94A3B8' }
          }
        })
        this.layerChart.setOption({
          tooltip: { trigger: 'axis' },
          legend: { data: layers, bottom: 0 },
          grid: { left: '3%', right: '4%', bottom: '12%', top: '5%', containLabel: true },
          xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 10, rotate: 30 } },
          yAxis: { type: 'value', axisLabel: { formatter: function(v) { return v >= 10000 ? (v/10000).toFixed(0) + '万' : v } } },
          series: series
        }, true)
      }
      // 占比饼图
      if (this.layerPieChart && this.layerStats.length) {
        var pieData = this.layerStats.map(function(l) {
          return { name: l.key + ' ' + l.label, value: l.totalRows || 0 }
        })
        this.layerPieChart.setOption({
          tooltip: { trigger: 'item', formatter: '{b}: {c} 万行 ({d}%)' },
          legend: { bottom: 0 },
          series: [{
            type: 'pie', radius: ['45%', '75%'], center: ['50%', '45%'],
            data: pieData,
            label: { formatter: '{b}\n{d}%' },
            itemStyle: { borderColor: '#fff', borderWidth: 2 }
          }]
        }, true)
      }
    },
    disposeLayerCharts: function() {
      if (this.layerTrendResizeObserver) { this.layerTrendResizeObserver.disconnect(); this.layerTrendResizeObserver = null }
      if (this.layerPieResizeObserver) { this.layerPieResizeObserver.disconnect(); this.layerPieResizeObserver = null }
      if (this.layerChart) { this.layerChart.dispose(); this.layerChart = null }
      if (this.layerPieChart) { this.layerPieChart.dispose(); this.layerPieChart = null }
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';

.table-growth-view {
  padding: @content-padding;
  min-height: 100%;
  background: @bg-color-page;
}

.section-meta {
  margin-left: @space-lg;
  color: @text-color-muted;
  font-size: @font-size-body;
}

.collect-btn {
  margin-left: @space-md;
}

.stale-tag {
  margin-left: @space-md;
}

.content-card {
  margin-top: @space-md;
  border-radius: @card-radius;
}

.high-growth-table {
  width: 100%;
}

.high-growth-table :deep(.vxe-table) {
  width: 100% !important;
}

.high-growth-table :deep(.vxe-table--header-wrapper) {
  background: @bg-color-table-header !important;
}

.high-growth-table :deep(.vxe-table--header-wrapper .vxe-cell) {
  background: @bg-color-table-header !important;
}

.high-growth-table :deep(.vxe-table--header-wrapper .vxe-cell--title) {
  color: @text-color !important;
  font-weight: @font-weight-semibold !important;
  font-size: @font-size-body !important;
}

.high-growth-table :deep(.vxe-table--body-wrapper .vxe-cell--label) {
  color: @text-color-secondary !important;
  font-size: @font-size-body !important;
}

.tree-panel {
  border: 1px solid rgba(24, 144, 255, 0.15);
  border-radius: 6px;
  padding: 12px;
  min-height: 500px;
  max-height: 540px;
  overflow: auto;
  background: #fff;
}

.tree-search {
  margin-bottom: 12px;
}

.schema-tree :deep(.ant-tree-node-content-wrapper) {
  font-size: 13px;
}

.tree-node-tablespace {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.tree-node-table {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.detail-panel {
  border: 1px solid rgba(24, 144, 255, 0.15);
  border-radius: 6px;
  padding: 12px;
  min-height: 500px;
  background: #fff;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 15px;
  font-weight: 600;
  color: #1890ff;
}

.table-name {
  margin-right: 8px;
}

.trend-chart {
  width: 100%;
  height: 420px;
}

.growth-tabs { margin-top: 0; }
.growth-tabs ::v-deep .ant-tabs-bar { margin-bottom: 16px; }
.growth-tabs ::v-deep .ant-tabs-nav .ant-tabs-tab { padding: 8px 20px; }

.layer-cards-row { margin-bottom: 0; }
.layer-stat-card { border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all 0.2s; }
.layer-stat-card:hover { transform: translateY(-3px); box-shadow: 0 4px 12px rgba(0,0,0,.12); }

.layer-card-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.layer-card-label { font-size: 12px; color: #64748B; }

.layer-card-body { display: flex; gap: 16px; margin-bottom: 10px; }
.layer-metric { display: flex; flex-direction: column; }
.layer-num { font-size: 24px; font-weight: 700; color: #1E293B; }
.layer-unit { font-size: 11px; color: #94A3B8; }

.layer-card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px dashed #E2E8F0; font-size: 12px; }
.trend-up { color: #EF4444; }
.trend-stable { color: #059669; }
.gate-rate { font-weight: 600; }

.layer-trend-chart { width: 100%; height: 340px; }
.layer-pie-chart { width: 100%; height: 340px; }
.chart-card { border-radius: 8px; }

.gate-pass { color: #059669; font-size: 12px; }
.gate-fail { color: #EF4444; font-size: 12px; }
.gate-na { color: #94A3B8; font-size: 12px; }
</style>
<style lang="less" scoped>
.high-growth-table .vxe-table--header-wrapper {
  background: #F8FAFC !important;
}
.high-growth-table .vxe-table--header-wrapper .vxe-cell {
  background: #F8FAFC !important;
}
.high-growth-table .vxe-table--header-wrapper .vxe-cell--title {
  color: #1E293B !important;
  font-weight: 600 !important;
  font-size: 13px !important;
}
.high-growth-table .vxe-table--body-wrapper .vxe-cell--label {
  color: #475569 !important;
  font-size: 13px !important;
}
</style>
