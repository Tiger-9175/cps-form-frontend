<template>
  <div class="dp-page dp-dashboard">
    <div class="dp-page-head">
      <div>
        <h2>运营看板</h2>
        <p>任务、样本、质检、成本与消费方指标实时概览。</p>
      </div>
      <div class="dp-page-actions">
        <span v-if="generatedAt" class="dp-updated">数据更新：{{ generatedAt }}</span>
        <a-button icon="reload" :loading="loading" @click="load">刷新</a-button>
      </div>
    </div>

    <!-- KPI 指标卡 -->
    <div class="dp-kpi-grid">
      <div
        v-for="card in kpiCards"
        :key="card.key"
        class="dp-kpi-card"
        :class="'tone-' + card.tone"
      >
        <div class="dp-kpi-top">
          <span class="dp-kpi-label">{{ card.label }}</span>
          <span class="dp-kpi-icon"><a-icon :type="card.icon" /></span>
        </div>
        <div class="dp-kpi-value">
          <span v-if="card.prefix" class="dp-kpi-prefix">{{ card.prefix }}</span>
          <span>{{ card.value }}</span>
          <span v-if="card.suffix" class="dp-kpi-suffix">{{ card.suffix }}</span>
        </div>
        <div class="dp-kpi-hint">{{ card.hint }}</div>
      </div>
    </div>

    <!-- 趋势与任务类型 -->
    <div class="dp-chart-row">
      <div class="dp-card dp-panel dp-panel-lg">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">近 {{ trendDays }} 天标注与质检趋势</div>
            <div class="dp-panel-sub">提交量、质检通过与质检驳回按日对比</div>
          </div>
          <a-tag color="blue">按日</a-tag>
        </div>
        <div ref="trendChart" class="dp-chart-box"></div>
      </div>

      <div class="dp-card dp-panel dp-panel-sm">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">任务类型分布</div>
            <div class="dp-panel-sub">各标注题型任务数量</div>
          </div>
        </div>
        <div ref="taskTypeChart" class="dp-chart-box"></div>
      </div>
    </div>

    <!-- 工作项流转与消费方供给 -->
    <div class="dp-chart-row">
      <div class="dp-card dp-panel dp-panel-sm">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">工作项流转状态</div>
            <div class="dp-panel-sub">待领取到已验收的全流程分布</div>
          </div>
        </div>
        <div ref="workItemChart" class="dp-chart-box"></div>
      </div>

      <div class="dp-card dp-panel dp-panel-lg">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">数据产品与消费方供给</div>
            <div class="dp-panel-sub">发布物、评测、知识包、训练包与反馈回流</div>
          </div>
        </div>
        <div class="dp-delivery-list">
          <div v-for="d in deliverables" :key="d.key" class="dp-delivery-item">
            <div class="dp-delivery-name">{{ d.name }}</div>
            <div class="dp-delivery-bar">
              <span :style="{ width: deliveryBarWidth(d.value), background: deliveryColor(d.key) }"></span>
            </div>
            <div class="dp-delivery-value">{{ d.value }}</div>
            <div class="dp-delivery-hint">{{ d.hint }}</div>
          </div>
          <a-empty v-if="!deliverables.length" description="暂无消费方交付数据" :image="false" />
        </div>
      </div>
    </div>

    <!-- 产能排行与最新任务 -->
    <div class="dp-chart-row">
      <div class="dp-card dp-panel dp-panel-sm">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">标注员产能排行</div>
            <div class="dp-panel-sub">按已验收工作项与积分排序</div>
          </div>
        </div>
        <div class="dp-rank-list">
          <div v-for="(u, i) in topAnnotators" :key="u.userId" class="dp-rank-item">
            <span class="dp-rank-no" :class="'rank-' + (i + 1)">{{ i + 1 }}</span>
            <span class="dp-rank-avatar">{{ (u.userName || 'U').slice(0, 1) }}</span>
            <div class="dp-rank-main">
              <div class="dp-rank-name">
                {{ u.userName }}
                <span class="dp-rank-level">{{ levelName(u.levelNo) }}</span>
              </div>
              <div class="dp-rank-bar">
                <span :style="{ width: annotatorBarWidth(u.acceptedItems) }"></span>
              </div>
              <div class="dp-rank-sub">
                认领 {{ u.claimedItems }} · 提交 {{ u.submittedItems }} · 通过 {{ u.passedItems }} · 驳回 {{ u.rejectedItems }}
              </div>
            </div>
            <div class="dp-rank-num">
              <b>{{ u.acceptedItems }}</b>
              <span>验收 · {{ fmtPoints(u.points) }} 分 · ¥{{ money(u.amount) }}</span>
            </div>
          </div>
          <a-empty v-if="!topAnnotators.length" description="暂无标注员数据" :image="false" />
        </div>
      </div>

      <div class="dp-card dp-panel dp-panel-lg">
        <div class="dp-panel-head">
          <div>
            <div class="dp-panel-title">最新任务进度</div>
            <div class="dp-panel-sub">最近创建的 {{ recentTasks.length }} 个任务 · 进度条按已验收 / 总数，计数为领取 / 提交 / 验收 / 总数</div>
          </div>
        </div>
        <a-table
          :columns="taskColumns"
          :data-source="recentTasks"
          :loading="loading"
          row-key="id"
          size="small"
          :pagination="false"
        >
          <template slot="task" slot-scope="text, record">
            <div class="dp-task-name">{{ record.taskName }}</div>
            <div class="dp-mono dp-muted">{{ record.taskCode }} · {{ record.datasetName || '-' }}</div>
          </template>
          <template slot="progress" slot-scope="text, record">
            <div class="dp-progress">
              <div class="dp-progress-bar">
                <span :style="{ width: taskProgress(record) + '%' }"></span>
              </div>
              <span class="dp-progress-text">
                {{ record.claimedItems }}/{{ record.submittedItems }}/{{ record.acceptedItems }}/{{ record.totalItems }}
              </span>
            </div>
          </template>
          <template slot="status" slot-scope="text">
            <span class="dp-status" :class="taskStatusClass(text)">{{ taskStatusText(text) }}</span>
          </template>
          <template slot="deadline" slot-scope="text">
            <span class="dp-mono dp-muted">{{ text || '-' }}</span>
          </template>
        </a-table>
      </div>
    </div>
  </div>
</template>

<script>
import dpService from '../data/dpService'
import { taskTypeMeta } from '../utils/dpTaskTypes'
import * as echarts from 'echarts'

const TASK_STATUS = {
  DRAFT: { text: '草稿', tone: 'is-warning' },
  PUBLISHED: { text: '已发布', tone: 'is-info' },
  IN_PROGRESS: { text: '进行中', tone: 'is-success' },
  COMPLETED: { text: '已完成', tone: 'is-success' },
  CLOSED: { text: '已关闭', tone: 'is-neutral' }
}

const WI_STATUS = {
  PENDING: { text: '待领取', color: '#94a3b8' },
  CLAIMED: { text: '已领取', color: '#2563eb' },
  IN_PROGRESS: { text: '标注中', color: '#0891b2' },
  SUBMITTED: { text: '待质检', color: '#d97706' },
  QC_PASSED: { text: '质检通过', color: '#16a34a' },
  QC_REJECTED: { text: '已驳回', color: '#b91c1c' },
  ACCEPTED: { text: '已验收', color: '#0b6b5d' }
}

const LEVEL_NAME = { GOLD: '金牌', SILVER: '银牌', BRONZE: '铜牌' }

const DELIVERY_COLOR = {
  release: '#0b6b5d',
  eval: '#2563eb',
  kb: '#7c3aed',
  training: '#0891b2',
  export: '#d97706',
  feedback: '#db2777'
}

export default {
  name: 'DpDashboardView',
  data() {
    return {
      loading: false,
      generatedAt: '',
      trendDays: 14,
      kpis: {},
      trend: [],
      taskStatus: [],
      taskTypeDist: [],
      workItemStatus: [],
      topAnnotators: [],
      recentTasks: [],
      deliverables: [],
      charts: {},
      taskColumns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 230 },
        { title: '进度（领/交/收/总）', scopedSlots: { customRender: 'progress' }, width: 190 },
        { title: '状态', dataIndex: 'status', width: 96, scopedSlots: { customRender: 'status' } },
        { title: '截止', dataIndex: 'deadline', width: 96, scopedSlots: { customRender: 'deadline' } }
      ]
    }
  },
  computed: {
    kpiCards() {
      const k = this.kpis || {}
      return [
        {
          key: 'tasks',
          label: '标注任务',
          icon: 'project',
          tone: 'blue',
          value: this.num(k.taskTotal),
          hint: `进行中 ${this.num(k.taskInProgress)} · 发布 ${this.num(k.taskPublished)} · 完成 ${this.num(k.taskCompleted)} · 草稿 ${this.num(k.taskDraft)}`
        },
        {
          key: 'items',
          label: '数据集与样本',
          icon: 'database',
          tone: 'cyan',
          value: this.num(k.itemTotal),
          suffix: ' 条',
          hint: `数据集 ${this.num(k.datasetTotal)} 个 · 冻结版本 ${this.num(k.frozenVersionTotal)} 个`
        },
        {
          key: 'products',
          label: '数据产品',
          icon: 'cloud-upload',
          tone: 'purple',
          value: this.num(k.releaseTotal),
          hint: `已发布 ${this.num(k.releasePublished)} · 条目 ${this.num(k.releaseItemTotal)} · 导出 ${this.num(k.exportSuccessTotal)}`
        },
        {
          key: 'quality',
          label: '质检拦截率',
          icon: 'audit',
          tone: 'orange',
          value: this.num(k.qcRejectRate).toFixed(1),
          suffix: '%',
          hint: `通过率 ${this.num(k.qcPassRate).toFixed(1)}% · 质检 ${this.num(k.qcReviewTotal)} 次 · 驳回 ${this.num(k.qcRejectTotal)}`
        },
        {
          key: 'qc',
          label: '待质检',
          icon: 'clock-circle',
          tone: 'gold',
          value: this.num(k.pendingQc),
          suffix: ' 条',
          hint: `待验收 ${this.num(k.pendingAccept)} 条 · 已验收 ${this.num(k.wiAccepted)} 条`
        },
        {
          key: 'cost',
          label: '单条有效成本',
          icon: 'account-book',
          tone: 'green',
          value: this.num(k.avgCostPerAccepted).toFixed(2),
          prefix: '¥',
          hint: `验收成本 ¥${this.money(k.acceptedAmount)} · 累计积分 ${this.fmtPoints(k.acceptedPoints)}`
        },
        {
          key: 'settle',
          label: '结算发放',
          icon: 'wallet',
          tone: 'red',
          value: this.money(k.paidAmount),
          prefix: '¥',
          hint: `待发放 ¥${this.money(k.pendingAmount)} · 发放积分 ${this.fmtPoints(k.paidPoints)}`
        },
        {
          key: 'consumer',
          label: '消费方交付物',
          icon: 'deployment-unit',
          tone: 'teal',
          value: this.num(k.consumerDeliverables),
          hint: `评测 ${this.num(k.evalSetTotal)} · 知识 ${this.num(k.kbPackageTotal)} · 训练 ${this.num(k.trainingPackageTotal)} · 导出 ${this.num(k.exportSuccessTotal)}`
        },
        {
          key: 'members',
          label: '标注成员',
          icon: 'team',
          tone: 'indigo',
          value: this.num(k.memberTotal),
          suffix: ' 人',
          hint: `反馈 ${this.num(k.feedbackTotal)} 条 · 待分诊 ${this.num(k.feedbackOpen)} · 高危 ${this.num(k.feedbackHigh)}`
        }
      ]
    }
  },
  created() {
    this.load()
    window.addEventListener('resize', this.resizeCharts)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeCharts)
    Object.keys(this.charts).forEach(key => {
      if (this.charts[key]) this.charts[key].dispose()
    })
    this.charts = {}
  },
  methods: {
    num(value) {
      const n = Number(value || 0)
      return isNaN(n) ? 0 : n
    },
    money(value) {
      return this.num(value).toFixed(2)
    },
    fmtPoints(value) {
      const n = this.num(value)
      return Number.isInteger(n) ? String(n) : n.toFixed(1)
    },
    levelName(code) {
      return LEVEL_NAME[code] || code || '铜牌'
    },
    taskStatusText(code) {
      return (TASK_STATUS[code] || {}).text || code || '-'
    },
    taskStatusClass(code) {
      return (TASK_STATUS[code] || {}).tone || 'is-neutral'
    },
    taskProgress(record) {
      const total = this.num(record.totalItems)
      if (total <= 0) return 0
      return Math.min(100, Math.round((this.num(record.acceptedItems) * 100) / total))
    },
    annotatorBarWidth(value) {
      const max = Math.max.apply(null, this.topAnnotators.map(x => this.num(x.acceptedItems)).concat([1]))
      return Math.max(6, Math.round((this.num(value) * 100) / max)) + '%'
    },
    deliveryBarWidth(value) {
      if (!this.deliverables.length) return '0%'
      const max = Math.max.apply(null, this.deliverables.map(x => this.num(x.value)).concat([1]))
      return Math.max(6, Math.round((this.num(value) * 100) / max)) + '%'
    },
    deliveryColor(key) {
      return DELIVERY_COLOR[key] || '#0b6b5d'
    },
    load() {
      this.loading = true
      dpService
        .dashboardOverview({ days: 14, top: 6 })
        .then(res => {
          const data = res.data || {}
          this.generatedAt = data.generatedAt || ''
          this.trendDays = data.trendDays || 14
          this.kpis = data.kpis || {}
          this.trend = data.trend || []
          this.taskStatus = data.taskStatus || []
          this.taskTypeDist = data.taskTypeDist || []
          this.workItemStatus = data.workItemStatus || []
          this.topAnnotators = data.topAnnotators || []
          this.recentTasks = data.recentTasks || []
          this.deliverables = data.deliverables || []
          this.$nextTick(this.renderCharts)
        })
        .finally(() => {
          this.loading = false
        })
    },
    resizeCharts() {
      Object.keys(this.charts).forEach(key => {
        if (this.charts[key]) this.charts[key].resize()
      })
    },
    ensureChart(key, ref) {
      if (!this.$refs[ref]) return null
      if (!this.charts[key]) {
        this.charts[key] = echarts.init(this.$refs[ref])
      }
      return this.charts[key]
    },
    renderCharts() {
      this.renderTrend()
      this.renderTaskType()
      this.renderWorkItem()
    },
    renderTrend() {
      const chart = this.ensureChart('trend', 'trendChart')
      if (!chart) return
      const dates = this.trend.map(x => x.date || '')
      const submit = this.trend.map(x => this.num(x.submit))
      const pass = this.trend.map(x => this.num(x.pass))
      const reject = this.trend.map(x => this.num(x.reject))
      chart.setOption(
        {
          tooltip: { trigger: 'axis' },
          legend: {
            right: 6,
            top: 0,
            itemWidth: 10,
            itemHeight: 10,
            textStyle: { color: '#64748b', fontSize: 11 }
          },
          grid: { left: 8, right: 16, top: 38, bottom: 6, containLabel: true },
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
              symbolSize: 6,
              data: submit,
              itemStyle: { color: '#2563eb' },
              lineStyle: { width: 2.5 },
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
              symbolSize: 6,
              data: pass,
              itemStyle: { color: '#16a34a' },
              lineStyle: { width: 2.5 }
            },
            {
              name: '质检驳回',
              type: 'line',
              smooth: true,
              symbol: 'circle',
              symbolSize: 6,
              data: reject,
              itemStyle: { color: '#dc2626' },
              lineStyle: { width: 2.5 }
            }
          ]
        },
        true
      )
    },
    renderTaskType() {
      const chart = this.ensureChart('taskType', 'taskTypeChart')
      if (!chart) return
      const counts = {}
      this.taskTypeDist.forEach(row => {
        const key = row.taskType || 'OTHER'
        counts[key] = (counts[key] || 0) + this.num(row.cnt)
      })
      const data = Object.keys(counts).map(key => {
        const meta = taskTypeMeta(key)
        return {
          name: meta.name,
          value: counts[key],
          itemStyle: { color: meta.color }
        }
      })
      chart.setOption(
        {
          tooltip: { trigger: 'item', formatter: '{b}：{c} 个（{d}%）' },
          legend: {
            bottom: 0,
            type: 'scroll',
            itemWidth: 9,
            itemHeight: 9,
            textStyle: { color: '#64748b', fontSize: 11 }
          },
          series: [
            {
              type: 'pie',
              radius: ['46%', '68%'],
              center: ['50%', '43%'],
              avoidLabelOverlap: true,
              label: { show: false },
              emphasis: { label: { show: true, fontSize: 13, fontWeight: 600 } },
              data: data.length ? data : [{ name: '暂无任务', value: 1, itemStyle: { color: '#e2e8f0' } }]
            }
          ]
        },
        true
      )
    },
    renderWorkItem() {
      const chart = this.ensureChart('workItem', 'workItemChart')
      if (!chart) return
      const rows = this.workItemStatus.slice().reverse()
      chart.setOption(
        {
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
          grid: { left: 8, right: 30, top: 10, bottom: 4, containLabel: true },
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
            data: rows.map(x => (WI_STATUS[x.status] || {}).text || x.status),
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: '#64748b', fontSize: 11 }
          },
          series: [
            {
              type: 'bar',
              barWidth: 12,
              label: {
                show: true,
                position: 'right',
                color: '#475569',
                fontSize: 11
              },
              data: rows.map(x => ({
                value: this.num(x.cnt),
                itemStyle: {
                  color: (WI_STATUS[x.status] || {}).color || '#64748b',
                  borderRadius: [0, 6, 6, 0]
                }
              }))
            }
          ]
        },
        true
      )
    }
  }
}
</script>

<style scoped>
.dp-page {
  padding: 2px;
}
.dp-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.dp-page-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #17212b;
}
.dp-page-head p {
  margin: 6px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-page-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dp-updated {
  font-size: 12px;
  color: #7b8794;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
.dp-muted {
  color: #5c6875;
  font-weight: 400;
}

/* KPI */
.dp-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.dp-kpi-card {
  --kpi: #0b6b5d;
  position: relative;
  overflow: hidden;
  padding: 14px 16px 13px;
  background: #ffffff;
  border: 1px solid #e3ebee;
  border-radius: 14px;
  box-shadow: 0 4px 14px rgba(16, 48, 52, 0.03);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.dp-kpi-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(16, 48, 52, 0.07);
}
.dp-kpi-card::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  width: 4px;
  height: 100%;
  background: var(--kpi);
  opacity: 0.78;
}
.dp-kpi-card.tone-blue { --kpi: #2563eb; }
.dp-kpi-card.tone-cyan { --kpi: #0891b2; }
.dp-kpi-card.tone-purple { --kpi: #7c3aed; }
.dp-kpi-card.tone-orange { --kpi: #ea580c; }
.dp-kpi-card.tone-gold { --kpi: #d97706; }
.dp-kpi-card.tone-green { --kpi: #16a34a; }
.dp-kpi-card.tone-red { --kpi: #dc2626; }
.dp-kpi-card.tone-teal { --kpi: #0b6b5d; }
.dp-kpi-card.tone-indigo { --kpi: #4f46e5; }
.dp-kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dp-kpi-label {
  font-size: 12px;
  color: #5c6875;
}
.dp-kpi-icon {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  color: var(--kpi);
  background: #f4f8f8;
}
.dp-kpi-value {
  margin-top: 8px;
  display: flex;
  align-items: baseline;
  gap: 3px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  color: #17212b;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
.dp-kpi-prefix {
  font-size: 15px;
  font-weight: 600;
  color: #5c6875;
}
.dp-kpi-suffix {
  font-size: 12px;
  font-weight: 500;
  color: #7b8794;
}
.dp-kpi-hint {
  margin-top: 6px;
  min-height: 17px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #7b8794;
}

/* panels & charts */
.dp-chart-row {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 14px;
}
.dp-card {
  background: #ffffff;
  border: 1px solid #e1e9ec;
  border-radius: 16px;
}
.dp-panel {
  min-width: 0;
  padding: 14px 18px 12px;
}
.dp-panel-lg {
  flex: 2 1 480px;
}
.dp-panel-sm {
  flex: 1 1 320px;
}
.dp-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}
.dp-panel-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #17212b;
}
.dp-panel-sub {
  margin-top: 3px;
  font-size: 11.5px;
  color: #7b8794;
}
.dp-chart-box {
  width: 100%;
  height: 258px;
}

/* deliverables */
.dp-delivery-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 10px 2px 6px;
}
.dp-delivery-item {
  display: grid;
  grid-template-columns: 78px 1fr 34px minmax(160px, 1.4fr);
  align-items: center;
  gap: 10px;
}
.dp-delivery-name {
  font-size: 12.5px;
  font-weight: 600;
  color: #33424f;
}
.dp-delivery-bar {
  height: 8px;
  border-radius: 999px;
  background: #eef3f4;
  overflow: hidden;
}
.dp-delivery-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}
.dp-delivery-value {
  font-size: 16px;
  font-weight: 700;
  color: #17212b;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dp-delivery-hint {
  font-size: 11.5px;
  color: #7b8794;
  line-height: 1.4;
}

/* annotator ranking */
.dp-rank-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 8px 0 4px;
}
.dp-rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dp-rank-no {
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #64748b;
  background: #f1f5f9;
}
.dp-rank-no.rank-1 {
  background: #fef3c7;
  color: #b45309;
}
.dp-rank-no.rank-2 {
  background: #e2e8f0;
  color: #475569;
}
.dp-rank-no.rank-3 {
  background: #ffedd5;
  color: #c2410c;
}
.dp-rank-avatar {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  background: linear-gradient(135deg, #0b6b5d, #0891b2);
}
.dp-rank-main {
  flex: 1;
  min-width: 0;
}
.dp-rank-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #1f2d3a;
}
.dp-rank-level {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 500;
  color: #075247;
  background: #e7f2ef;
}
.dp-rank-bar {
  height: 6px;
  margin: 6px 0 4px;
  border-radius: 999px;
  background: #eef3f4;
  overflow: hidden;
}
.dp-rank-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #0b6b5d, #38b2ac);
  transition: width 0.3s ease;
}
.dp-rank-sub {
  font-size: 11px;
  color: #7b8794;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dp-rank-num {
  flex: 0 0 auto;
  text-align: right;
}
.dp-rank-num b {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: #0b6b5d;
  line-height: 1.2;
}
.dp-rank-num span {
  font-size: 10.5px;
  color: #7b8794;
  white-space: nowrap;
}

/* recent tasks table */
.dp-task-name {
  font-size: 13px;
  font-weight: 600;
  color: #1f2d3a;
  line-height: 1.4;
}
.dp-progress {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dp-progress-bar {
  flex: 1;
  min-width: 46px;
  height: 6px;
  border-radius: 999px;
  background: #eef3f4;
  overflow: hidden;
}
.dp-progress-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #0b6b5d, #38b2ac);
}
.dp-progress-text {
  flex: 0 0 auto;
  font-size: 11px;
  color: #5c6875;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 900px) {
  .dp-delivery-item {
    grid-template-columns: 70px 1fr 30px;
  }
  .dp-delivery-hint {
    grid-column: 1 / -1;
  }
}
</style>
