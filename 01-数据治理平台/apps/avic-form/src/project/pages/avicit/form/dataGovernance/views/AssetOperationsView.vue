<!--
  资产运营驾驶舱（AO-01/AO-08）
  - 资产全景驾驶舱 + KPI 卡片
  - 资产总量趋势 / 活跃度分布 / 价值等级 / 质量健康度
  - 支持图表下钻跳转
-->
<template>
  <div class="asset-operations-page"><a-spin :spinning="loading">
      <!-- 第1行：4个运营KPI卡片 -->
      <a-row :gutter="16" style="margin-bottom:16px">
        <a-col :span="6">
          <a-card :bordered="false" class="kpi-card kpi-card--blue">
            <div class="kpi-inner">
              <div class="kpi-text">
                <a-statistic title="资产注册率" :value="stats.regRate" suffix="%"
                  :value-style="{ color: '#2563EB', fontSize: '28px' }" />
              </div>
              <div class="kpi-ring">
                <a-progress type="circle" :percent="stats.regRate" :width="64"
                  :stroke-color="{ '0%': '#108ee9', '100%': '#2563EB' }" />
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="kpi-card kpi-card--green">
            <div class="kpi-inner">
              <div class="kpi-text">
                <a-statistic title="资产活跃率" :value="stats.activeRate" suffix="%"
                  :value-style="{ color: '#059669', fontSize: '28px' }" />
              </div>
              <div class="kpi-ring">
                <a-progress type="circle" :percent="stats.activeRate" :width="64"
                  :stroke-color="{ '0%': '#059669', '100%': '#34D399' }" />
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="kpi-card kpi-card--orange">
            <div class="kpi-inner">
              <div class="kpi-text">
                <a-statistic title="资产退役率" :value="stats.retireRate" suffix="%"
                  :value-style="{ color: '#F59E0B', fontSize: '28px' }" />
              </div>
              <div class="kpi-ring">
                <a-progress type="circle" :percent="stats.retireRate" :width="64"
                  :stroke-color="{ '0%': '#F59E0B', '100%': '#FBBF24' }" />
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="kpi-card kpi-card--purple">
            <div class="kpi-inner">
              <div class="kpi-text">
                <a-statistic title="资产健康率" :value="stats.healthRate" suffix="%"
                  :value-style="{ color: '#8B5CF6', fontSize: '28px' }" />
              </div>
              <div class="kpi-ring">
                <a-progress type="circle" :percent="stats.healthRate" :width="64"
                  :stroke-color="{ '0%': '#8B5CF6', '100%': '#A78BFA' }" />
              </div>
            </div>
          </a-card>
        </a-col>
      </a-row>

      <!-- 第2行：资产总量趋势 + 活跃度分布 -->
      <a-row :gutter="16" style="margin-bottom:16px">
        <a-col :span="12">
          <a-card title="资产总量趋势（近12个月）" size="small" :bordered="false">
            <template #extra>
              <a-button type="link" size="small" @click="drillToLifecycle">
                查看详情 <a-icon type="right" />
              </a-button>
            </template>
            <div ref="trendChartRef" class="chart-container"></div>
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="资产活跃度分布" size="small" :bordered="false">
            <template #extra>
              <a-button type="link" size="small" @click="drillToColdHeat">
                冷热分析 <a-icon type="right" />
              </a-button>
            </template>
            <div ref="vitalityChartRef" class="chart-container"></div>
          </a-card>
        </a-col>
      </a-row>

      <!-- 第3行：价值等级分布 + 质量健康度分布 -->
      <a-row :gutter="16" style="margin-bottom:16px">
        <a-col :span="12">
          <a-card title="价值等级分布（按月趋势）" size="small" :bordered="false">
            <template #extra>
              <a-button type="link" size="small" @click="drillToValueAssessment">
                价值评估 <a-icon type="right" />
              </a-button>
            </template>
            <div ref="valueChartRef" class="chart-container"></div>
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="质量健康度分布（按数据架构）" size="small" :bordered="false">
            <template #extra>
              <a-button type="link" size="small" @click="drillToCatalog">
                资产目录 <a-icon type="right" />
              </a-button>
            </template>
            <div ref="healthChartRef" class="chart-container"></div>
          </a-card>
        </a-col>
      </a-row>

      <!-- 第4行：快捷操作入口 -->
      <a-row :gutter="16">
        <a-col :span="6">
          <a-card :bordered="false" class="quick-action-card" hoverable @click="drillToColdHeat">
            <div class="quick-action-content">
              <a-icon type="fire" class="action-icon action-icon--red" />
              <span>冷热数据识别</span>
              <a-icon type="arrow-right" class="action-arrow" />
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="quick-action-card" hoverable @click="drillToRetire">
            <div class="quick-action-content">
              <a-icon type="retirement" class="action-icon action-icon--orange" />
              <span>退役影响分析</span>
              <a-icon type="arrow-right" class="action-arrow" />
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="quick-action-card" hoverable @click="drillToValueAssessment">
            <div class="quick-action-content">
              <a-icon type="rise" class="action-icon action-icon--purple" />
              <span>数据价值评估</span>
              <a-icon type="arrow-right" class="action-arrow" />
            </div>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="quick-action-card" hoverable @click="drillToCatalog">
            <div class="quick-action-content">
              <a-icon type="database" class="action-icon action-icon--blue" />
              <span>资产目录管理</span>
              <a-icon type="arrow-right" class="action-arrow" />
            </div>
          </a-card>
        </a-col>
      </a-row>
    </a-spin>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'AssetOperationsView',
  data() {
    return {
      loading: true,
      stats: { regRate: 0, activeRate: 0, retireRate: 0, healthRate: 0 },
      trends: [],
      vitalityDistribution: [],
      valueTrend: [],
      healthDistribution: [],
      trendChart: null,
      vitalityChart: null,
      valueChart: null,
      healthChart: null
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.renderTrendChart()
      this.renderVitalityChart()
      this.renderValueChart()
      this.renderHealthChart()
    })
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    this.disposeCharts()
  },
  methods: {
    disposeCharts() {
      if (this.trendChart) { this.trendChart.dispose(); this.trendChart = null }
      if (this.vitalityChart) { this.vitalityChart.dispose(); this.vitalityChart = null }
      if (this.valueChart) { this.valueChart.dispose(); this.valueChart = null }
      if (this.healthChart) { this.healthChart.dispose(); this.healthChart = null }
    },
    handleResize() {
      if (this.trendChart) this.trendChart.resize()
      if (this.vitalityChart) this.vitalityChart.resize()
      if (this.valueChart) this.valueChart.resize()
      if (this.healthChart) this.healthChart.resize()
    },
    renderTrendChart() {
      var ref = this.$refs.trendChartRef
      if (!ref || !this.trends || !this.trends.length) return
      if (this.trendChart) this.trendChart.dispose()
      this.trendChart = echarts.init(ref)
      var months = this.trends.map(function(t) { return t.month })
      var totalData = this.trends.map(function(t) { return t.totalAssets })
      var activeData = this.trends.map(function(t) { return t.activeAssets })
      this.trendChart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['资产总量', '活跃资产'], bottom: 0 },
        xAxis: { type: 'category', data: months },
        yAxis: { type: 'value' },
        series: [
          { name: '资产总量', type: 'line', data: totalData, smooth: true,
            lineStyle: { color: '#2563EB', width: 2 },
            itemStyle: { color: '#2563EB' },
            areaStyle: { color: 'rgba(37,99,235,0.08)' } },
          { name: '活跃资产', type: 'line', data: activeData, smooth: true,
            lineStyle: { color: '#059669', width: 2 },
            itemStyle: { color: '#059669' },
            areaStyle: { color: 'rgba(5,150,105,0.08)' } }
        ]
      })
    },
    renderVitalityChart() {
      var ref = this.$refs.vitalityChartRef
      if (!ref || !this.vitalityDistribution || !this.vitalityDistribution.length) return
      if (this.vitalityChart) this.vitalityChart.dispose()
      this.vitalityChart = echarts.init(ref)
      var colors = { '高频': '#EF4444', '中频': '#F59E0B', '低频': '#06B6D4', '僵尸': '#9CA3AF' }
      var data = this.vitalityDistribution.map(function(d) {
        return { name: d.type, value: d.value, itemStyle: { color: colors[d.type] || '#bfbfbf' } }
      })
      this.vitalityChart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0 },
        series: [{
          type: 'pie', radius: ['45%', '72%'], center: ['50%', '48%'],
          data: data,
          label: { show: true, formatter: '{b}\n{d}%' }
        }]
      })
    },
    renderValueChart() {
      var ref = this.$refs.valueChartRef
      if (!ref || !this.valueTrend || !this.valueTrend.length) return
      if (this.valueChart) this.valueChart.dispose()
      this.valueChart = echarts.init(ref)
      var months = this.valueTrend.map(function(t) { return t.month })
      var colors = { S: '#52c41a', A: '#1890ff', B: '#faad14', C: '#fa8c16', D: '#ff4d4f' }
      var levels = ['S', 'A', 'B', 'C', 'D']
      var series = levels.map(function(level) {
        return {
          name: level + '级', type: 'bar', stack: 'total',
          data: this.valueTrend.map(function(t) { return t[level] || 0 }),
          itemStyle: { color: colors[level] }
        }
      }.bind(this))
      this.valueChart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { data: levels.map(function(l) { return l + '级' }), bottom: 0 },
        xAxis: { type: 'category', data: months },
        yAxis: { type: 'value' },
        series: series
      })
    },
    renderHealthChart() {
      var ref = this.$refs.healthChartRef
      if (!ref || !this.healthDistribution || !this.healthDistribution.length) return
      if (this.healthChart) this.healthChart.dispose()
      this.healthChart = echarts.init(ref)
      var domains = this.healthDistribution.map(function(d) { return d.domain })
      var healthTypes = ['健康', '亚健康', '问题', '严重']
      var healthColors = { '健康': '#059669', '亚健康': '#F59E0B', '问题': '#F97316', '严重': '#EF4444' }
      var series = healthTypes.map(function(type) {
        return {
          name: type, type: 'bar', stack: 'total',
          data: this.healthDistribution.map(function(d) { return d[type] || 0 }),
          itemStyle: { color: healthColors[type] }
        }
      }.bind(this))
      this.healthChart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { data: healthTypes, bottom: 0 },
        xAxis: { type: 'category', data: domains },
        yAxis: { type: 'value' },
        series: series
      })
    },
    drillToColdHeat() {
      this.$emit('navigate', { path: 'asset-operations', params: { activeTab: 'cold-heat' } })
    },
    drillToRetire() {
      this.$emit('navigate', { path: 'asset-operations', params: { activeTab: 'retire' } })
    },
    drillToValueAssessment() {
      this.$emit('navigate', { path: 'asset-operations', params: { activeTab: 'assessment' } })
    },
    drillToCatalog() {
      this.$emit('navigate', { path: 'asset-overview', params: { activeTab: 'catalog' } })
    },
    drillToLifecycle() {
      this.$emit('navigate', { path: 'asset-governance', params: { activeTab: 'lifecycle' } })
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.asset-operations-page {
  padding: 0;
}

.kpi-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  .kpi-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .kpi-text { flex: 1; }
  .kpi-ring { flex-shrink: 0; }
}

.chart-container {
  width: 100%;
  height: 300px;
}

.quick-action-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  cursor: pointer;
  .quick-action-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    .action-icon { font-size: 22px; }
    .action-icon--red { color: #EF4444; }
    .action-icon--orange { color: #F59E0B; }
    .action-icon--purple { color: #8B5CF6; }
    .action-icon--blue { color: #2563EB; }
    .action-arrow { color: @text-color-muted; font-size: 14px; }
  }
}

.asset-operations-page ::v-deep .ant-card-head {
  background: @bg-color-table-header;
}
</style>
