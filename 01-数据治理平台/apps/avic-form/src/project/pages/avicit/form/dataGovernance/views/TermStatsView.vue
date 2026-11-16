<!--
  术语覆盖度统计（TM-07）
  功能：统计卡片 + 按数据架构术语数量柱状图 + 按数据架构映射覆盖率柱状图 + 未映射术语清单
-->
<template>
  <div class="term-stats-view">
    <!-- 统计卡片 -->
    <a-row :gutter="16" style="margin-bottom: 16px;">
      <a-col :span="6">
        <a-card size="small" :body-style="{ padding: '16px' }">
          <a-statistic title="术语总数" :value="statsData.totalTerms" :value-style="{ color: '#1890ff' }">
            <template slot="prefix"><a-icon type="file-text" /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small" :body-style="{ padding: '16px' }">
          <a-statistic title="已发布数" :value="statsData.publishedTerms" :value-style="{ color: '#52c41a' }">
            <template slot="prefix"><a-icon type="check-circle" /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small" :body-style="{ padding: '16px' }">
          <a-statistic title="已映射数" :value="statsData.mappedTerms" :value-style="{ color: '#722ed1' }">
            <template slot="prefix"><a-icon type="link" /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small" :body-style="{ padding: '16px' }">
          <a-statistic title="覆盖率" :value="statsData.coverageRate + '%'" :value-style="{ color: statsData.coverageRate >= 80 ? '#52c41a' : '#faad14' }">
            <template slot="prefix"><a-icon type="pie-chart" /></template>
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <!-- 图表区域 -->
    <a-row :gutter="16" style="margin-bottom: 16px;">
      <a-col :span="12">
        <a-card :bordered="false" size="small" title="按数据架构术语数量">
          <div ref="termCountChart" style="height: 300px;"></div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card :bordered="false" size="small" title="按数据架构映射覆盖率">
          <div ref="mappingRateChart" style="height: 300px;"></div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 未映射术语清单 -->
    <a-card :bordered="false" size="small" title="未映射术语清单">
      <a-table
        :columns="unmappedColumns"
        :data-source="unmappedTermList"
        :pagination="false"
        :row-key="record => record.termCode"
        size="small"
      >
        <template slot="category" slot-scope="text">
          <a-tag :color="getCatColor(text)">{{ text }}</a-tag>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'TermStatsView',
  data() {
    return {
      statsData: {
        totalTerms: 0,
        publishedTerms: 0,
        mappedTerms: 0,
        coverageRate: 0
      },
      domainStats: [],
      unmappedTermList: [],
      unmappedColumns: [
        { title: '编码', dataIndex: 'termCode', key: 'termCode', width: 100 },
        { title: '名称', dataIndex: 'termName', key: 'termName', width: 120 },
        { title: '分类', dataIndex: 'category', key: 'category', width: 80, scopedSlots: { customRender: 'category' } },
        { title: '定义说明', dataIndex: 'definition', key: 'definition' }
      ]
    }
  },
  mounted() {
    this.$nextTick(function() {
      this.initCharts()
    })
  },
  activated() {
    this.$nextTick(function() {
      this.initCharts()
    })
  },
  methods: {
    getCatColor(cat) {
      var map = { '财务': 'blue', '人力': 'green', '运营': 'orange', '销售': 'red', '技术': 'cyan', '安全': 'purple' }
      return map[cat] || 'default'
    },
    initCharts() {
      this.initTermCountChart()
      this.initMappingRateChart()
    },
    initTermCountChart() {
      var chartDom = this.$refs.termCountChart
      if (!chartDom) return
      var chart = echarts.init(chartDom)
      var categories = (this.domainStats || []).map(function(d) { return d.domain })
      var counts = (this.domainStats || []).map(function(d) { return d.termCount })
      var colors = (this.domainStats || []).map(function(d) { return d.color })
      chart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: categories },
        yAxis: { type: 'value', name: '术语数量' },
        series: [{
          type: 'bar',
          data: counts.map(function(v, i) {
            return { value: v, itemStyle: { color: colors[i] || '#1890ff' } }
          }),
          barWidth: '50%',
          label: { show: true, position: 'top' }
        }]
      })
      this._termCountChart = chart
    },
    initMappingRateChart() {
      var chartDom = this.$refs.mappingRateChart
      if (!chartDom) return
      var chart = echarts.init(chartDom)
      var categories = (this.domainStats || []).map(function(d) { return d.domain })
      var rates = (this.domainStats || []).map(function(d) { return d.mappingRate })
      chart.setOption({
        tooltip: { trigger: 'axis', formatter: '{b}: {c}%' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: categories },
        yAxis: { type: 'value', name: '映射覆盖率(%)', max: 100 },
        series: [{
          type: 'bar',
          data: rates,
          barWidth: '50%',
          itemStyle: {
            color: function(params) {
              return params.value >= 80 ? '#52c41a' : params.value >= 50 ? '#faad14' : '#ff4d4f'
            }
          },
          label: { show: true, position: 'top', formatter: '{c}%' }
        }]
      })
      this._mappingRateChart = chart
    }
  },
  beforeDestroy() {
    if (this._termCountChart) {
      this._termCountChart.dispose()
    }
    if (this._mappingRateChart) {
      this._mappingRateChart.dispose()
    }
  }
}
</script>

<style scoped>
.term-stats-view {
  padding: 0;
}
</style>
