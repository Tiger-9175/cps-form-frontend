<template>
  <div class="an-page">
    <PageHead title="运营看板" subtitle="任务、标注、质检与积分的实时概览">
      <template #extra>
        <a-button icon="reload" :loading="loading" @click="load">刷新</a-button>
      </template>
    </PageHead>

    <div class="an-kpi-grid">
      <StatCard label="任务总数" :value="overview.taskTotal || 0" icon="project" color="#2563eb"
        :hint="`进行中 ${overview.taskRunning || 0} 个`" />
      <StatCard label="样本总量" :value="overview.itemTotal || 0" icon="database" color="#0891b2"
        :hint="`数据集 ${overview.datasetTotal || 0} 个`" />
      <StatCard label="待质检" :value="overview.pendingQc || 0" icon="audit" color="#7c3aed" hint="提交后进入队列" />
      <StatCard label="累计发放积分" :value="fmtPoints(overview.pointIssued)" icon="wallet" color="#059669"
        :hint="`已验收 ${overview.passedTotal || 0} 包`" />
      <StatCard label="活跃标注员" :value="overview.memberTotal || 0" icon="team" color="#db2777" />
      <StatCard label="今日提交" :value="overview.submitToday || 0" icon="rise" color="#f59e0b" suffix=" 包" />
    </div>

    <div class="db-row">
      <div class="an-card db-chart db-chart-lg">
        <div class="db-chart-head">
          <div>
            <div class="db-chart-title">近 14 天提交趋势</div>
            <div class="db-chart-sub">提交量与质检通过量的日度对比</div>
          </div>
          <a-tag color="blue">按日</a-tag>
        </div>
        <div ref="trendChart" class="db-chart-body"></div>
      </div>

      <div class="an-card db-chart db-chart-sm">
        <div class="db-chart-head">
          <div>
            <div class="db-chart-title">任务类型分布</div>
            <div class="db-chart-sub">按数据类型统计任务数</div>
          </div>
        </div>
        <div ref="typeChart" class="db-chart-body"></div>
      </div>
    </div>

    <div class="db-row">
      <div class="an-card db-chart db-chart-sm">
        <div class="db-chart-head">
          <div>
            <div class="db-chart-title">任务状态</div>
            <div class="db-chart-sub">全量任务的状态构成</div>
          </div>
        </div>
        <div ref="statusChart" class="db-chart-body"></div>
      </div>

      <div class="an-card db-rank db-chart-lg">
        <div class="db-chart-head">
          <div>
            <div class="db-chart-title">标注员产能 TOP</div>
            <div class="db-chart-sub">按质检通过包数排序</div>
          </div>
          <a @click="$emit('navigate', { platform: 'admin', menu: 'qc' })">去质检中心</a>
        </div>
        <div class="db-rank-list">
          <div v-for="(u, i) in topAnnotators" :key="u.userId" class="db-rank-item">
            <span class="db-rank-no" :class="'rank-' + (i + 1)">{{ i + 1 }}</span>
            <span class="db-rank-avatar">{{ (u.userName || 'U').slice(0, 1) }}</span>
            <div class="db-rank-main">
              <div class="db-rank-name">
                {{ u.userName }}
                <span class="db-rank-level">{{ levelName(u.levelNo) }}</span>
              </div>
              <div class="db-rank-bar">
                <span :style="{ width: barWidth(u.passedItems) }"></span>
              </div>
            </div>
            <div class="db-rank-num an-num">
              <b>{{ u.passedItems }}</b>
              <span>包 · {{ u.points }} 分</span>
            </div>
          </div>
          <a-empty v-if="!topAnnotators.length" description="暂无数据" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatCard from '../components/StatCard.vue'
import annotationService from '../data/annotationService'
import { typeMeta, TASK_STATUS, LEVELS } from '../utils/constants'
import { fmtPoints } from '../utils/format'
import * as echarts from 'echarts'

export default {
  name: 'DashboardView',
  components: { PageHead, StatCard },
  data() {
    return {
      loading: false,
      overview: {},
      trend: [],
      typeDist: [],
      taskStatus: [],
      topAnnotators: [],
      charts: {}
    }
  },
  created() {
    this.load()
    window.addEventListener('resize', this.resizeCharts)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeCharts)
    Object.values(this.charts).forEach(c => c && c.dispose())
  },
  methods: {
    fmtPoints,
    levelName(code) {
      return (LEVELS[code] || LEVELS.BRONZE).name
    },
    barWidth(v) {
      const max = Math.max(...this.topAnnotators.map(x => Number(x.passedItems || 0)), 1)
      return Math.round((Number(v || 0) / max) * 100) + '%'
    },
    resizeCharts() {
      Object.values(this.charts).forEach(c => c && c.resize())
    },
    load() {
      this.loading = true
      Promise.all([
        annotationService.statsOverview(),
        annotationService.statsTrend(14),
        annotationService.statsTypeDistribution(),
        annotationService.statsTaskStatus(),
        annotationService.statsTopAnnotators(6)
      ])
        .then(([ov, tr, td, ts, top]) => {
          this.overview = ov.data || {}
          this.trend = tr.data || []
          this.typeDist = td.data || []
          this.taskStatus = ts.data || []
          this.topAnnotators = top.data || []
          this.$nextTick(this.renderCharts)
        })
        .finally(() => {
          this.loading = false
        })
    },
    renderCharts() {
      this.renderTrend()
      this.renderType()
      this.renderStatus()
    },
    ensureChart(key, ref) {
      if (!this.$refs[ref]) return null
      if (!this.charts[key]) {
        this.charts[key] = echarts.init(this.$refs[ref])
      }
      return this.charts[key]
    },
    renderTrend() {
      const chart = this.ensureChart('trend', 'trendChart')
      if (!chart) return
      const dates = this.trend.map(x => x.date)
      const submit = this.trend.map(x => Number(x.submit || 0))
      const pass = this.trend.map(x => Number(x.pass || 0))
      chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { right: 6, top: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: '#64748b', fontSize: 11 } },
        grid: { left: 6, right: 10, top: 36, bottom: 4, containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: dates,
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
          axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        series: [
          {
            name: '提交量',
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 5,
            data: submit,
            itemStyle: { color: '#2563eb' },
            lineStyle: { width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(37,99,235,0.22)' },
                { offset: 1, color: 'rgba(37,99,235,0)' }
              ])
            }
          },
          {
            name: '质检通过',
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 5,
            data: pass,
            itemStyle: { color: '#10b981' },
            lineStyle: { width: 2 }
          }
        ]
      })
    },
    renderType() {
      const chart = this.ensureChart('type', 'typeChart')
      if (!chart) return
      const data = this.typeDist.map(x => ({
        name: typeMeta(x.dataType).name,
        value: Number(x.taskCount || 0),
        itemStyle: { color: typeMeta(x.dataType).color }
      }))
      chart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}：{c} 个任务（{d}%）' },
        legend: { bottom: 2, itemWidth: 9, itemHeight: 9, textStyle: { color: '#64748b', fontSize: 11 } },
        series: [
          {
            type: 'pie',
            radius: ['48%', '70%'],
            center: ['50%', '44%'],
            avoidLabelOverlap: true,
            label: { show: false },
            emphasis: { label: { show: true, fontSize: 13, fontWeight: 600 } },
            data: data.length ? data : [{ name: '暂无', value: 1, itemStyle: { color: '#e2e8f0' } }]
          }
        ]
      })
    },
    renderStatus() {
      const chart = this.ensureChart('status', 'statusChart')
      if (!chart) return
      const rows = this.taskStatus.slice().reverse()
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: 6, right: 16, top: 10, bottom: 4, containLabel: true },
        xAxis: {
          type: 'value',
          minInterval: 1,
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
          axisLabel: { color: '#94a3b8', fontSize: 11 }
        },
        yAxis: {
          type: 'category',
          data: rows.map(x => (TASK_STATUS[x.status] || {}).name || x.status),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11 }
        },
        series: [
          {
            type: 'bar',
            barWidth: 12,
            data: rows.map(x => Number(x.count || 0)),
            itemStyle: {
              borderRadius: [0, 6, 6, 0],
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#38bdf8' },
                { offset: 1, color: '#2563eb' }
              ])
            }
          }
        ]
      })
    }
  }
}
</script>

<style scoped>
.db-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  align-items: stretch;
  flex-wrap: wrap;
}
.db-chart {
  padding: 14px 16px 8px;
  min-width: 0;
}
.db-chart-lg {
  flex: 2;
  min-width: 420px;
}
.db-chart-sm {
  flex: 1;
  min-width: 320px;
}
.db-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}
.db-chart-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--an-ink);
}
.db-chart-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.db-chart-body {
  height: 240px;
  width: 100%;
}
.db-rank {
  padding: 14px 18px;
}
.db-rank-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
}
.db-rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.db-rank-no {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #64748b;
  background: #f1f5f9;
  flex-shrink: 0;
}
.db-rank-no.rank-1 {
  background: #fef3c7;
  color: #b45309;
}
.db-rank-no.rank-2 {
  background: #e2e8f0;
  color: #475569;
}
.db-rank-no.rank-3 {
  background: #ffedd5;
  color: #c2410c;
}
.db-rank-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  background: linear-gradient(135deg, #2563eb, #06b6d4);
}
.db-rank-main {
  flex: 1;
  min-width: 0;
}
.db-rank-name {
  font-size: 12.5px;
  color: var(--an-text);
  margin-bottom: 4px;
}
.db-rank-level {
  margin-left: 6px;
  font-size: 10.5px;
  color: #94a3b8;
}
.db-rank-bar {
  height: 5px;
  border-radius: 4px;
  background: #f1f5f9;
  overflow: hidden;
}
.db-rank-bar span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #38bdf8, #2563eb);
  transition: width 0.5s;
}
.db-rank-num {
  text-align: right;
  flex-shrink: 0;
}
.db-rank-num b {
  font-size: 15px;
  color: var(--an-ink);
  margin-right: 4px;
}
.db-rank-num span {
  font-size: 11px;
  color: #94a3b8;
}
</style>
