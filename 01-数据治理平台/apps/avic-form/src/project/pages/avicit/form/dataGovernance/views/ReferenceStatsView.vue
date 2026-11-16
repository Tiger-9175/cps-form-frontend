<!--
  统计分析（RD-06）
  统计卡片 + 按数据架构柱状图 + 码值引用Top10 + 未引用码表清单
-->
<template>
  <div class="reference-stats-view">
    <!-- 统计卡片 -->
    <a-row :gutter="16" class="stats-cards">
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-dict">
          <a-statistic title="码表总数" :value="statsData.totalDicts" suffix="个">
            <a-icon slot="prefix" type="database" style="color: #1890ff;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-values">
          <a-statistic title="码值总数" :value="statsData.totalValues" suffix="条">
            <a-icon slot="prefix" type="unordered-list" style="color: #52c41a;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-mappings">
          <a-statistic title="映射总数" :value="statsData.totalMappings" suffix="条">
            <a-icon slot="prefix" type="link" style="color: #722ed1;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-changes">
          <a-statistic title="本周变更数" :value="statsData.weeklyChanges" suffix="次">
            <a-icon slot="prefix" type="reload" style="color: #fa8c16;" />
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <!-- 图表 + 表格 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <!-- 按业务域统计柱状图 -->
      <a-col :span="12">
        <a-card title="按数据架构统计码表数量" :bordered="false" :loading="loading" class="chart-card">
          <div ref="domainBarChart" class="chart-box" style="width: 100%; height: 320px;"></div>
        </a-card>
      </a-col>
      <!-- 码值引用 Top10 -->
      <a-col :span="12">
        <a-card title="码值引用 Top10" :bordered="false" :loading="loading" class="chart-card">
          <a-table
            :columns="topRefColumns"
            :data-source="topRefList"
            :pagination="false"
            row-key="rank"
            size="small"
          >
            <template slot="rank" slot-scope="text, record">
              <a-tag :color="record.rank <= 3 ? 'red' : record.rank <= 5 ? 'orange' : 'blue'">
                {{ record.rank }}
              </a-tag>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 未引用码表清单 -->
    <a-row style="margin-top: 16px;">
      <a-col :span="24">
        <a-card title="未引用码表清单" :bordered="false" :loading="loading">
          <a-table
            :columns="unrefDictColumns"
            :data-source="unrefDictList"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <template slot="status" slot-scope="text, record">
              <a-badge
                :status="record.status === '启用' ? 'success' : 'default'"
                :text="record.status"
              />
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import referenceStatsService from '@projectPages/avicit/form/dataGovernance/data/referenceStatsService'
import * as echarts from 'echarts'

export default {
  name: 'ReferenceStatsView',
  data: function() {
    return {
      loading: true,
      statsData: {
        totalDicts: 0,
        totalValues: 0,
        totalMappings: 0,
        weeklyChanges: 0
      },
      domainStats: [],
      topRefList: [],
      unrefDictList: [],
      chartInstance: null
    }
  },
  computed: {
    topRefColumns: function() {
      return [
        { title: '排名', key: 'rank', scopedSlots: { customRender: 'rank' }, width: 60 },
        { title: '码值编码', dataIndex: 'code', key: 'code', width: 120 },
        { title: '码值名称', dataIndex: 'name', key: 'name', width: 80 },
        { title: '所属码表', dataIndex: 'dictName', key: 'dictName', width: 90 },
        { title: '引用次数', dataIndex: 'refCount', key: 'refCount', width: 90 },
        { title: '涉及系统', dataIndex: 'systemCount', key: 'systemCount', width: 80 }
      ]
    },
    unrefDictColumns: function() {
      return [
        { title: '编码', dataIndex: 'code', key: 'code', width: 140 },
        { title: '名称', dataIndex: 'name', key: 'name', width: 120 },
        { title: '所属系统', dataIndex: 'systemName', key: 'systemName', width: 130 },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '状态', key: 'status', scopedSlots: { customRender: 'status' }, width: 80 }
      ]
    }
  },
  mounted: function() {
    this.loadData()
  },
  beforeDestroy: function() {
    if (this.chartInstance) {
      this.chartInstance.dispose()
      this.chartInstance = null
    }
  },
  methods: {
    loadData: async function() {
      var self = this
      self.loading = true
      try {
        var data = await referenceStatsService.getOverview()
        var stats = data.stats || {}
        self.statsData = {
          totalDicts: stats.totalDicts || 0,
          totalValues: stats.totalValues || 0,
          totalMappings: stats.totalMappings || 0,
          weeklyChanges: stats.weeklyChanges || 0
        }
        self.domainStats = data.domainStats || []
        self.topRefList = data.topRefList || []
        self.unrefDictList = data.unrefDictList || []
      } catch (e) {
        self.domainStats = []
        self.topRefList = []
        self.unrefDictList = []
      }
      self.loading = false
      self.$nextTick(function() {
        self.initDomainBarChart()
      })
    },
    initDomainBarChart: function() {
      var self = this
      if (!self.$refs.domainBarChart) return
      if (self.chartInstance) {
        self.chartInstance.dispose()
      }
      self.chartInstance = echarts.init(self.$refs.domainBarChart)
      var option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' }
        },
        legend: {
          data: ['码表数量', '码值数量']
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: self.domainStats.map(function(d) { return d.domain })
        },
        yAxis: {
          type: 'value'
        },
        series: [
          {
            name: '码表数量',
            type: 'bar',
            data: self.domainStats.map(function(d) { return d.dictCount }),
            itemStyle: {
              color: function(params) {
                var colors = ['#1890ff', '#52c41a', '#faad14', '#722ed1']
                return colors[params.dataIndex % colors.length]
              }
            },
            barWidth: '40%',
            label: {
              show: true,
              position: 'top'
            }
          },
          {
            name: '码值数量',
            type: 'bar',
            data: self.domainStats.map(function(d) { return d.valueCount }),
            itemStyle: {
              color: '#d9d9d9'
            },
            barWidth: '40%',
            label: {
              show: true,
              position: 'top'
            }
          }
        ]
      }
      self.chartInstance.setOption(option)
      window.addEventListener('resize', self.handleResize)
    },
    handleResize: function() {
      if (this.chartInstance) {
        this.chartInstance.resize()
      }
    }
  }
}
</script>

<style scoped>
.reference-stats-view {
  padding: 0;
}
.stats-cards {
  margin-bottom: 0;
}
.stat-card {
  text-align: center;
}
.stat-card .ant-statistic-title {
  font-size: 13px;
  color: #666;
}
.chart-box {
  min-height: 300px;
}
</style>
