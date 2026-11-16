<template>
  <div class="standard-dashboard">
    <!-- 顶部统计卡片 -->
    <a-row :gutter="16" class="stat-cards">
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-catalog">
          <a-statistic title="标准目录" :value="summary.catalogCount" suffix="个">
            <a-icon slot="prefix" type="folder" style="color: #1890ff;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-items">
          <a-statistic title="标准条目" :value="summary.itemCount" suffix="条">
            <a-icon slot="prefix" type="file-text" style="color: #52c41a;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-bindings">
          <a-statistic title="绑定总数" :value="summary.bindingCount" suffix="条">
            <a-icon slot="prefix" type="link" style="color: #722ed1;" />
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card card-compliance">
          <a-statistic
            title="合规率"
            :value="summary.complianceRate"
            suffix="%"
            :value-style="{ color: summary.complianceRate >= 80 ? '#52c41a' : '#ff4d4f' }"
          >
            <a-icon slot="prefix" type="check-circle" style="color: #faad14;" />
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <!-- 图表区 -->
    <a-row :gutter="16" class="chart-row">
      <!-- 左：标准类型分布（饼图） -->
      <a-col :span="12">
        <a-card title="标准类型分布" :bordered="false" class="chart-card" :loading="chartLoading">
          <div ref="typePieChart" class="std-chart-box" style="width: 100%; height: 300px;"></div>
        </a-card>
      </a-col>
      <!-- 右：严重程度分布（柱状图） -->
      <a-col :span="12">
        <a-card title="严重程度分布" :bordered="false" class="chart-card" :loading="chartLoading">
          <div ref="severityBarChart" class="std-chart-box" style="width: 100%; height: 300px;"></div>
        </a-card>
      </a-col>
    </a-row>

    <div class="chart-row-flex">
      <!-- 左：合规率趋势（折线图） -->
      <div class="chart-col chart-col-wide">
        <a-card title="合规率趋势（近30日）" :bordered="false" class="chart-card" :loading="chartLoading">
          <div ref="trendLineChart" class="std-chart-box std-chart-box--trend" style="width: 100%; height: 320px;"></div>
        </a-card>
      </div>
      <!-- 右：最新绑定/活动 -->
      <div class="chart-col chart-col-narrow">
        <a-card title="最近活动" :bordered="false" class="chart-card" :loading="chartLoading">
          <a-timeline v-if="recentActivities.length > 0">
            <a-timeline-item
              v-for="(act, idx) in recentActivities"
              :key="idx"
              :color="act.type === 'check' ? (act.compliant ? 'green' : 'red') : 'blue'"
            >
              <div class="timeline-content">
                <div class="timeline-title">{{ act.title }}</div>
                <div class="timeline-time">{{ act.time }}</div>
              </div>
            </a-timeline-item>
          </a-timeline>
          <a-empty v-else description="暂无活动" />
        </a-card>
      </div>
    </div>
  </div>
</template>

<script>
import { STANDARD } from '../data/standardService'
import * as echarts from 'echarts'
import chartResizeMixin from '@projectPages/avicit/form/dataGovernance/utils/chartResizeMixin'

export default {
  name: 'StandardDashboard',
  components: {},
  mixins: [chartResizeMixin],
  data() {
    return {
      summary: {
        catalogCount: 0,
        itemCount: 0,
        bindingCount: 0,
        complianceRate: 0
      },
      chartLoading: true,
      typePieChart: null,
      severityBarChart: null,
      trendLineChart: null,
      recentActivities: [],
      typeData: [],
      severityData: [],
      trendData: []
    }
  },
  mounted() {
    this.fetchDashboardData()
    this._resizeHandler = () => {
      this.debouncedResizeAll([this.typePieChart, this.severityBarChart, this.trendLineChart])
    }
    window.addEventListener('resize', this._resizeHandler)
  },
  // keep-alive 激活时重新加载数据
  activated() {
    // 先销毁旧图表，确保用新的布局尺寸重新初始化
    this.disposeCharts()
    this.fetchDashboardData()
  },
  beforeDestroy() {
    window.removeEventListener('resize', this._resizeHandler)
    this.disposeCharts()
  },
  methods: {
    async fetchDashboardData() {
      this.chartLoading = true
      let hasData = false
      try {
        const [summaryRes, statsRes, activitiesRes] = await Promise.all([
          STANDARD.getDashboardSummary(),
          STANDARD.getDashboardCharts(),
          STANDARD.getDashboardActivities()
        ])

        const sd = summaryRes.data || {}
        const cd = statsRes.data || {}
        const ad = activitiesRes.data || []

        hasData = (sd.catalogCount && sd.catalogCount > 0)
          || (cd.typeDistribution && cd.typeDistribution.length > 0)
          || (ad && ad.length > 0)

        if (hasData) {
          this.summary = {
            catalogCount: sd.catalogCount || 0,
            itemCount: sd.itemCount || 0,
            bindingCount: sd.bindingCount || 0,
            complianceRate: sd.complianceRate || 0
          }
          this.typeData = cd.typeDistribution || []
          this.severityData = cd.severityDistribution || []
          this.trendData = cd.complianceTrend || []
          this.recentActivities = ad.slice(0, 6)
        }
      } catch (err) {
        console.error('加载仪表盘数据失败', err)
      }

      this.chartLoading = false
      this.$nextTick(() => {
        setTimeout(() => {
          this.renderTypePieChart()
          this.renderSeverityBarChart()
          this.renderTrendLineChart()
          // 再延迟 resize 确保布局完成
          setTimeout(() => {
            this._resizeHandler && this._resizeHandler()
          }, 200)
        }, 500)
      })
    },

    // ========== 类型分布饼图 ==========
    renderTypePieChart() {
      if (!this.$refs.typePieChart) return
      if (this.typePieChart) this.typePieChart.dispose()
      this.typePieChart = echarts.init(this.$refs.typePieChart)

      const pieData = (this.typeData || []).filter(d => d.value > 0)
      const option = {
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c} 条 ({d}%)'
        },
        legend: {
          bottom: 5,
          left: 'center',
          textStyle: { fontSize: 12 }
        },
        grid: {
          top: 10,
          bottom: 60
        },
        series: [{
          name: '标准类型',
          type: 'pie',
          radius: ['40%', '65%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            position: 'outside',
            formatter: '{b}\n{d}%',
            fontSize: 11
          },
          emphasis: {
            label: { fontSize: 14, fontWeight: 'bold' }
          },
          data: pieData
        }]
      }
      this.typePieChart.setOption(option)
    },

    // ========== 严重程度柱状图 ==========
    renderSeverityBarChart() {
      if (!this.$refs.severityBarChart) return
      if (this.severityBarChart) this.severityBarChart.dispose()
      this.severityBarChart = echarts.init(this.$refs.severityBarChart)

      const barData = (this.severityData || []).filter(d => d.value > 0)
      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' }
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '10%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: barData.map(d => d.name),
          axisLabel: { fontSize: 12 }
        },
        yAxis: {
          type: 'value',
          name: '条数',
          minInterval: 1
        },
        series: [{
          name: '条目数',
          type: 'bar',
          barWidth: '45%',
          data: barData.map(d => ({
            value: d.value,
            itemStyle: {
              color: d.color || '#1890ff'
            }
          })),
          label: {
            show: true,
            position: 'top',
            fontSize: 12
          }
        }]
      }
      this.severityBarChart.setOption(option)
    },

    // ========== 合规率趋势折线图 ==========
    renderTrendLineChart() {
      if (!this.$refs.trendLineChart) return
      if (this.trendLineChart) this.trendLineChart.dispose()
      this.trendLineChart = echarts.init(this.$refs.trendLineChart)

      const option = {
        tooltip: {
          trigger: 'axis',
          formatter: '{b}<br/>合规率: {c}%'
        },
        xAxis: {
          type: 'category',
          data: this.trendData.map(d => d.date),
          axisLabel: { fontSize: 11, rotate: 45 },
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          name: '合规率 (%)',
          min: 0,
          max: 100,
          interval: 20
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '15%',
          containLabel: true
        },
        series: [{
          name: '合规率',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: this.trendData.map(d => d.rate),
          itemStyle: { color: '#2563EB' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(37,99,235,0.3)' },
              { offset: 1, color: 'rgba(37,99,235,0.05)' }
            ])
          },
          markLine: {
            silent: true,
            data: [{
              yAxis: 80,
              label: { formatter: '目标线 80%' },
              lineStyle: { color: '#059669', type: 'dashed' }
            }]
          }
        }]
      }
      this.trendLineChart.setOption(option)
    },

    disposeCharts() {
      [this.typePieChart, this.severityBarChart, this.trendLineChart].forEach(chart => {
        if (chart && !chart.isDisposed()) chart.dispose()
      })
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.standard-dashboard {
  padding: @space-lg;
  background: @bg-color-page;
  min-height: 500px;
}

.stat-cards {
  margin-bottom: @space-lg;
}

.stat-card {
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
}

.card-catalog { border-top: 3px solid @brand-primary; }
.card-items { border-top: 3px solid @success-color; }
.card-bindings { border-top: 3px solid @accent-purple; }
.card-compliance { border-top: 3px solid @warning-color; }

.chart-row {
  margin-bottom: @space-lg;

  ::v-deep .ant-col {
    display: flex;
  }
}

.chart-row-flex {
  display: flex;
  gap: @space-lg;
  margin-bottom: @space-lg;
}
.chart-col {
  display: flex;
}
.chart-col > * {
  flex: 1;
  display: flex;
}
.chart-col-wide { flex: 2; min-width: 0; }
.chart-col-narrow { flex: 1; min-width: 0; }
.chart-card {
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  min-height: 380px;
  width: 100%;
  display: flex;
  flex-direction: column;

  ::v-deep .ant-card-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 320px;
  }

  ::v-deep .ant-card-head-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
    letter-spacing: @letter-spacing-h2;
  }
}

.std-chart-box {
  width: 100%;
  height: 300px;
}

.std-chart-box--trend {
  height: 320px;
}

.timeline-content {
  line-height: 1.4;
}

.timeline-title {
  font-size: @font-size-body;
  color: @text-color;
}

.timeline-time {
  font-size: @font-size-sm;
  color: @text-color-muted;
  margin-top: @space-xs;
}
</style>
