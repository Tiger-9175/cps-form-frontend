<!--
  质量管理驾驶舱 （V3.0.4 优化：Mock模式开关 + 字段对齐 + 设计令牌样式）
  样式规范：航枢设计令牌（@brand-primary / @text-color / @shadow-1 / @card-radius）
-->
<template>
  <div class="quality-dashboard">
    <!-- 操作栏 -->
    <div class="page-section-actions">
      <a-button type="primary" size="small" @click="refreshAll" :loading="refreshing">
        <a-icon type="reload" /> 刷新
      </a-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row-flex">
      <a-card :bordered="false" class="stat-card stat-card--red">
        <a-statistic title="未闭环问题" :value="stats.openIssues || 0" :value-style="valueStyle('red')">
          <template #prefix><a-icon type="warning" class="stat-icon stat-icon--red" /></template>
        </a-statistic>
        <div class="last-check-detail">待处理 / 已定级 / 已派单 / 整改中 / 待复检</div>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--green">
        <a-statistic title="已闭环" :value="stats.closedIssues || 0" :value-style="valueStyle('green')">
          <template #prefix><a-icon type="check-circle" class="stat-icon stat-icon--green" /></template>
        </a-statistic>
        <div class="last-check-detail">已整改并复检通过</div>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--amber">
        <a-statistic title="已忽略 / 接受风险" :value="stats.ignoredIssues || 0" :value-style="valueStyle('amber')">
          <template #prefix><a-icon type="stop" class="stat-icon stat-icon--amber" /></template>
        </a-statistic>
        <div class="last-check-detail">含 误报</div>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--blue">
        <a-statistic title="闭环率" :value="stats.closedRate || 0" suffix="%" :value-style="valueStyle('blue')">
          <template #prefix><a-icon type="percentage" class="stat-icon stat-icon--blue" /></template>
        </a-statistic>
        <div class="last-check-detail">已闭环 / 问题总数</div>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--blue">
        <a-statistic title="数据质量分" :value="score.score || 0" :suffix="score.levelText ? ' ' + score.levelText : ''" :value-style="valueStyle('purple')">
          <template #prefix><a-icon type="dashboard" class="stat-icon stat-icon--blue" /></template>
        </a-statistic>
        <div class="last-check-detail">{{ score.familyCount || 0 }} 个问题族 · 总扣分 {{ score.totalDeduction || 0 }}</div>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--blue">
        <a-statistic title="最近检查" :value="lastCheck.time || '--'" :value-style="{ color: '#1E293B', fontWeight: 600, fontSize: '14px' }">
          <template #prefix><a-icon type="clock-circle" class="stat-icon stat-icon--blue" /></template>
        </a-statistic>
        <div class="last-check-detail">
          发现 <b>{{ lastCheck.issuesFound || 0 }}</b> 个问题
          <a-badge
            :status="lastCheck.status === 'COMPLETED' ? 'success' : lastCheck.status === 'FAILED' ? 'error' : 'default'"
            :text="lastCheck.status === 'COMPLETED' ? '完成' : lastCheck.status === 'FAILED' ? '失败' : '未执行'"
          />
        </div>
      </a-card>
    </div>

    <!-- 类型分布 + 严重程度分布 -->
    <a-row :gutter="16" class="chart-row">
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title"><span class="card-title-bar"></span>问题类型分布</span>
          <div ref="typeChart" class="chart-box"></div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title"><span class="card-title-bar"></span>严重程度分布</span>
          <div ref="severityChart" class="chart-box"></div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 状态分布（9 态）+ 整改模式分布（B2 新增） -->
    <a-row :gutter="16" class="chart-row">
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title"><span class="card-title-bar"></span>问题状态分布（9 态）</span>
          <div class="status-dist">
            <div v-for="s in byStatus" :key="s.status" class="status-dist__item">
              <span class="status-dist__name">{{ s.statusText || s.status }}</span>
              <a-progress
                :percent="stats.total ? Math.round(s.count * 1000 / stats.total) / 10 : 0"
                :show-info="false"
                size="small"
                :stroke-color="statusColor(s.status)"
              />
              <span class="status-dist__count">{{ s.count }}</span>
            </div>
            <div v-if="!byStatus.length" class="empty-tip">暂无数据</div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title"><span class="card-title-bar"></span>整改模式分布（四级）</span>
          <div class="status-dist">
            <div v-for="m in byFixMode" :key="m.fixMode" class="status-dist__item">
              <span class="status-dist__name">{{ m.fixModeText || m.fixMode }}</span>
              <a-progress
                :percent="stats.total ? Math.round(m.count * 1000 / stats.total) / 10 : 0"
                :show-info="false"
                size="small"
                :stroke-color="fixModeColor(m.fixMode)"
              />
              <span class="status-dist__count">{{ m.count }}</span>
            </div>
            <div v-if="!byFixMode.length" class="empty-tip">暂无数据</div>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 周趋势 -->
    <a-row :gutter="16" class="chart-row">
      <a-col :span="24">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title"><span class="card-title-bar"></span>最近8周新增问题趋势</span>
          <div ref="trendChart" class="chart-box chart-box--trend"></div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 问题族视角（B2 新增：把万级明细收敛为个位数问题族，附质量分扣分明细） -->
    <a-card :bordered="false" size="small" class="table-card">
      <span slot="title"><span class="card-title-bar"></span>问题族视角（按根因聚合）</span>
      <vxe-table :data="families" size="small" stripe max-height="350" show-overflow="title">
        <vxe-column field="groupKey" title="问题族（类型@所属库）" min-width="230" />
        <vxe-column field="issueTypeText" title="类型" width="120" />
        <vxe-column field="affectedCount" title="影响对象数" width="110" />
        <vxe-column field="tableCount" title="涉及表数" width="100" />
        <vxe-column field="severity" title="严重级" width="90" />
        <vxe-column field="weight" title="权重" width="70" />
        <vxe-column field="deduction" title="扣分" width="80" />
        <vxe-column field="closed" title="状态" width="100">
          <template #default="{ row }">
            <a-tag :color="row.closed ? 'green' : 'orange'">{{ row.closed ? '已闭环' : '未闭环' }}</a-tag>
          </template>
        </vxe-column>
      </vxe-table>
      <div v-if="!families.length" class="empty-tip">暂无问题族数据</div>
    </a-card>

    <!-- 运营指标（B3：质量维度覆盖 / 自动化占比 / 任务成功率） -->
    <a-row :gutter="16" class="chart-row">
      <a-col :span="14">
        <a-card :bordered="false" size="small" class="chart-card">
          <span slot="title">
            <span class="card-title-bar"></span>质量维度覆盖
            <a-tag style="margin-left: 8px;" :color="metrics.coveredDimensionCount === metrics.totalDimensionCount ? 'green' : 'orange'">
              {{ metrics.coveredDimensionCount || 0 }} / {{ metrics.totalDimensionCount || 0 }} 维
            </a-tag>
          </span>
          <div class="status-dist">
            <div v-for="d in dimensions" :key="d.dimension" class="status-dist__item">
              <span class="status-dist__name">{{ d.dimensionText }}</span>
              <a-progress
                :percent="maxIssueByDim ? Math.round(d.issueCount * 1000 / maxIssueByDim) / 10 : 0"
                :show-info="false"
                size="small"
                :stroke-color="d.covered ? '#2563EB' : '#CBD5E1'"
              />
              <span class="status-dist__count">{{ d.issueCount }}</span>
              <a-tag :color="d.covered ? 'green' : 'default'" style="margin-left: 6px; margin-right: 0;">
                {{ d.covered ? '已覆盖' : '未覆盖' }}
              </a-tag>
            </div>
            <div v-if="!dimensions.length" class="empty-tip">暂无维度数据</div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="10">
        <a-card :bordered="false" size="small" class="chart-card">
          <!-- 2026-09-12：L0 自动整改已关闭，本卡口径改为"问题按整改模式分布"。
               注意后端 automationRatio = (L0类 + L1类) / 问题总数，是"问题分类占比"，
               并非"已自动整改的比例"，原标题"自动化整改占比"会误导。 -->
          <span slot="title"><span class="card-title-bar"></span>整改模式分布与任务成功率</span>
          <a-row :gutter="8" style="margin-top: 8px;">
            <a-col :span="12">
              <a-statistic title="L0/L1 类问题占比" :value="automation.automationRatio || 0" suffix="%" :value-style="valueStyle('blue')" />
              <div class="last-check-detail">L0 类（需人工处置）{{ automation.l0Count || 0 }} · L1 脚本待审 {{ automation.l1Count || 0 }}</div>
            </a-col>
            <a-col :span="12">
              <a-statistic title="检查任务成功率" :value="taskSuccess.successRate || 0" suffix="%" :value-style="valueStyle('green')" />
              <div class="last-check-detail">共 {{ taskSuccess.total || 0 }} 次 · 完成 {{ taskSuccess.completed || 0 }} · 失败 {{ taskSuccess.failed || 0 }}</div>
            </a-col>
          </a-row>
        </a-card>
      </a-col>
    </a-row>

    <!-- 检查任务历史 -->
    <a-card :bordered="false" size="small" class="table-card">
      <span slot="title"><span class="card-title-bar"></span>检查任务历史</span>
      <vxe-table :data="pagedTaskList" size="small" stripe max-height="300" show-overflow="title">
        <vxe-column field="id" title="任务ID" width="90" />
        <vxe-column field="taskName" title="任务名称" min-width="200" />
        <vxe-column field="scopeType" title="范围" width="90" />
        <vxe-column field="checkMode" title="模式" width="90" />
        <vxe-column field="status" title="状态" width="100">
          <template #default="{ row }">
            <a-badge
              :status="row.status === 'COMPLETED' ? 'success' : row.status === 'FAILED' ? 'error' : 'processing'"
              :text="row.status === 'COMPLETED' ? '完成' : row.status === 'FAILED' ? '失败' : row.status"
            />
          </template>
        </vxe-column>
        <vxe-column field="issuesFound" title="发现问题" width="100" />
        <vxe-column field="totalRules" title="规则/总数" width="110" />
        <vxe-column field="completedRules" title="已完成" width="90" />
        <vxe-column field="operator" title="操作人" width="100" />
        <vxe-column field="createTime" title="创建时间" width="160" />
        <vxe-column field="endTime" title="完成时间" width="160" />
      </vxe-table>
      <a-pagination
        :current="taskPageNum"
        :page-size="taskPageSize"
        :total="taskList.length"
        :page-size-options="['5', '10', '20', '50']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onTaskPageChange"
        @showSizeChange="onTaskSizeChange"
        style="margin-top: 12px; text-align: right;"
      />
      <div v-if="taskList.length === 0 && !loadingTasks" class="empty-tip">
        暂无检查任务记录，请先<router-link to="/monitor/quality-rules">配置规则</router-link>并执行检查
      </div>
    </a-card>

    <!-- 规则分布 TOP -->
    <a-card :bordered="false" size="small" class="table-card">
      <span slot="title"><span class="card-title-bar"></span>检查规则 -- 发现问题 TOP 20</span>
      <vxe-table :data="byRule" size="small" stripe max-height="350" show-overflow="title">
        <vxe-column field="ruleName" title="规则名称" min-width="220" />
        <vxe-column field="issueCount" title="问题数" width="120" sortable />
        <vxe-column field="issueRatio" title="占全部问题(%)" width="160" sortable />
      </vxe-table>
    </a-card>

  </div>
</template>

<script>
import qualityService from '../data/qualityService'
import * as echarts from 'echarts'


export default {
  name: 'QualityDashboardView',
  components: {},
  data() {
    return {
      stats: { open: 0, fixed: 0, ignored: 0, total: 0 },
      lastCheck: { time: '--', issuesFound: 0, status: 'NONE' },
      byType: [],
      bySeverity: [],
      byRule: [],
      // B2 新增：9 态分布 / 整改模式分布 / 问题族 / 质量分
      byStatus: [],
      byFixMode: [],
      families: [],
      score: {},
      // B3 新增：运营指标（维度覆盖 / 自动化占比 / 任务成功率）
      metrics: {},
      dimensions: [],
      automation: {},
      taskSuccess: {},
      trend: [],
      taskList: [],
      loadingStats: false,
      loadingTasks: false,
      refreshing: false,
      // 检查任务历史分页参数
      taskPageNum: 1,
      taskPageSize: 10
    }
  },
  computed: {
    /**
     * 维度问题数的最大值（B3：作为维度覆盖进度条的百分比基准）
     */
    maxIssueByDim() {
      if (!this.dimensions || !this.dimensions.length) return 0
      return this.dimensions.reduce((max, d) => Math.max(max, d.issueCount || 0), 0)
    },
    /**
     * 当前页展示的检查任务历史列表
     */
    pagedTaskList() {
      const startIdx = (this.taskPageNum - 1) * this.taskPageSize
      return this.taskList.slice(startIdx, startIdx + this.taskPageSize)
    },
  },
  mounted() {
    this.loadAll()
  },
  methods: {
    /**
     * 检查任务历史分页页码变化
     */
    onTaskPageChange(page, pageSize) {
      this.taskPageNum = page
      this.taskPageSize = pageSize
    },
    /**
     * 检查任务历史分页每页条数变化
     */
    onTaskSizeChange(current, size) {
      this.taskPageNum = 1
      this.taskPageSize = size
    },
    /**
     * 加载全部数据（生产模式）
     */
    async loadAll() {
      this.loadingStats = true
      this.loadingTasks = true
      try {
        // ★ 响应拦截器（utils/request.js）返回的是 ApiResponse 整体 { success, message, data }，
        //   真实业务数据在 .data 里。此处统一解包，并兼容 mock/裸对象结构。
        const statRes = await this.withTimeout(qualityService.getStats(), 20000, 'stats')
        const statData = (statRes && statRes.data) ? statRes.data : (statRes || {})
        if (statData && Object.keys(statData).length > 0) {
          this.stats = statData.summary || { openIssues: 0, closedIssues: 0, ignoredIssues: 0, total: 0, closedRate: 0 }
          this.lastCheck = statData.lastCheck || { time: '--', issuesFound: 0, status: 'NONE' }
          this.byType = statData.byType || []
          this.bySeverity = statData.bySeverity || []
          // B2：9 态分布 / 整改模式分布 / 问题族 / 质量分
          this.byStatus = statData.byStatus || []
          this.byFixMode = statData.byFixMode || []
          this.families = statData.families || []
          this.score = statData.score || {}
          // TOP20：后端 passRate 是用「问题数/问题总数」近似的伪通过率（检查次数不可得），
          // 这里改为语义准确的「占全部问题(%)」——同时去掉与问题数重复的"检查次数"列
          const ruleTotal = (statData.summary && statData.summary.total) || 0
          this.byRule = (statData.byRule || []).map(r => Object.assign({}, r, {
            issueRatio: ruleTotal > 0 ? Math.round((r.issueCount || 0) * 10000 / ruleTotal) / 100 : 0
          }))
          this.trend = statData.trend || []
        }

        const taskRes = await this.withTimeout(
          qualityService.getCheckTasks({ pageNum: 1, pageSize: 50 }), 20000, 'tasks')
        this.taskList = taskRes.data || []

        // B3：运营指标（单独 try，加载失败不影响主看板）
        try {
          const metricsRes = await this.withTimeout(qualityService.getOperationMetrics(), 20000, 'metrics')
          const metricsData = (metricsRes && metricsRes.data) ? metricsRes.data : (metricsRes || {})
          if (metricsData && Object.keys(metricsData).length > 0) {
            this.metrics = metricsData
            this.dimensions = metricsData.dimensions || []
            this.automation = metricsData.automation || {}
            this.taskSuccess = metricsData.taskSuccess || {}
          }
        } catch (metricsErr) {
          console.warn('运营指标加载失败（不影响主看板）:', metricsErr)
        }
      } catch (e) {
        console.warn('Dashboard load failed:', e)
        this.$message.warning('质量驾驶舱数据加载失败，请稍后刷新重试')
      } finally {
        this.loadingStats = false
        this.loadingTasks = false
        this.$nextTick(() => {
          try { this.renderCharts() } catch (chartErr) {
            console.warn('Chart render failed:', chartErr)
          }
        })
      }
    },

    /** Promise 超时包装器 */
    withTimeout(promise, ms, label) {
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`${label} timeout after ${ms}ms`)), ms))
      return Promise.race([promise, timeout])
    },

    async refreshAll() {
      this.refreshing = true
      try {
        await this.loadAll()
      } finally {
        this.refreshing = false
      }
    },

    /**
     * ECharts 渲染 3 个图表
     * 字段对齐说明：
     *   - byType: mock 字段 { name, count, color }，使用 t.name / t.count
     *   - bySeverity: mock 字段 { severity, name, count, color }，使用 s.severity / s.count
     *   - trend: mock 字段 { week, newIssues, date, passRate, issueCount }，使用 t.week / t.newIssues
     */
    renderCharts() {
      const echartLib = echarts || window.echarts
      if (!echartLib) return

      // 辅助函数：初始化或复用 ECharts 实例，检查容器尺寸
      const initChart = (el) => {
        if (!el) return null
        // 检查容器是否有真实尺寸
        if (el.offsetWidth === 0 || el.offsetHeight === 0) {
          console.warn('[Chart] 容器尺寸为0，跳过初始化', el)
          return null
        }
        // 销毁已有实例，避免重复初始化警告
        const existing = echarts.getInstanceByDom(el)
        if (existing) {
          existing.dispose()
        }
        return echarts.init(el)
      }

      // 1) 类型分布饼图（环形）
      if (this.$refs.typeChart && this.byType.length > 0) {
        const typeChart = initChart(this.$refs.typeChart)
        if (typeChart) {
          typeChart.setOption({
            tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
            legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 12 } },
            color: ['#2563EB', '#059669', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'],
            series: [{
              type: 'pie',
              radius: ['40%', '70%'],
              center: ['50%', '45%'],
              label: { formatter: '{b}: {c}', color: '#475569', fontSize: 12 },
              data: this.byType.map(t => ({ name: t.name || t.text || t.type, value: t.count }))
            }]
          })
        }
      }

      // 2) 严重程度饼图
      if (this.$refs.severityChart && this.bySeverity.length > 0) {
        const sevChart = initChart(this.$refs.severityChart)
        if (sevChart) {
          const sevColors = { HIGH: '#EF4444', MEDIUM: '#F59E0B', LOW: '#2563EB' }
          sevChart.setOption({
            tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
            legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 12 } },
            series: [{
              type: 'pie',
              radius: '65%',
              center: ['50%', '45%'],
              label: { formatter: '{b}: {c}', color: '#475569', fontSize: 12 },
              data: this.bySeverity.map(s => ({
                name: s.severity === 'HIGH' ? '高' : s.severity === 'MEDIUM' ? '中' : '低',
                value: s.count,
                itemStyle: { color: sevColors[s.severity] || '#64748B' }
              }))
            }]
          })
        }
      }

      // 3) 周趋势折线图（取最近8周）
      if (this.$refs.trendChart && this.trend.length > 0) {
        const trChart = initChart(this.$refs.trendChart)
        if (trChart) {
          // 取最近8周数据
          const recent8 = this.trend.slice(-8).reverse()
          trChart.setOption({
            tooltip: { trigger: 'axis' },
            grid: { left: 50, right: 30, top: 30, bottom: 40 },
            xAxis: {
              type: 'category',
              data: recent8.map(t => t.week || t.date),
              axisLabel: { color: '#64748B', fontSize: 12 }
            },
            yAxis: {
              type: 'value',
              name: '新增问题数',
              nameTextStyle: { color: '#64748B', fontSize: 12 },
              axisLabel: { color: '#64748B', fontSize: 12 },
              splitLine: { lineStyle: { color: '#F1F5F9' } }
            },
            series: [{
              type: 'line',
              data: recent8.map(t => t.newIssues || t.issueCount || 0),
              smooth: true,
              areaStyle: { color: 'rgba(37,99,235,0.15)' },
              itemStyle: { color: '#2563EB' },
              lineStyle: { width: 2, color: '#2563EB' }
            }]
          })
        }
      }
    },

    /** 统计数值样式（按色彩角色） */
    valueStyle(role) {
      var colorMap = {
        blue: '#2563EB',
        green: '#059669',
        amber: '#F59E0B',
        red: '#EF4444',
        purple: '#8B5CF6'
      }
      return { color: colorMap[role] || '#1E293B', fontWeight: 600 }
    },

    /**
     * 9 态状态色（B2：与状态机取值一一对应）
     */
    statusColor(status) {
      var map = {
        OPEN: '#EF4444',
        TRIAGED: '#F97316',
        ASSIGNED: '#F59E0B',
        FIXING: '#2563EB',
        PENDING_VERIFY: '#8B5CF6',
        CLOSED: '#059669',
        IGNORED: '#94A3B8',
        FALSE_POSITIVE: '#94A3B8',
        ACCEPTED_RISK: '#0EA5E9'
      }
      return map[status] || '#94A3B8'
    },

    /**
     * 整改模式色（B2：L0 类（需人工处置）/ L1 脚本待审 / L2 工单派发 / L3 仅告警）
     */
    fixModeColor(fixMode) {
      var map = { L0: '#059669', L1: '#2563EB', L2: '#F59E0B', L3: '#94A3B8' }
      return map[fixMode] || '#94A3B8'
    },

  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.quality-dashboard {
  padding: 0;
}

/* 页面标题 */

.title-icon {
  color: @brand-primary;
  margin-right: @space-xs;
}

/* 统计卡片行 */
.stats-row-flex {
  display: flex;
  gap: @space-lg;
  margin-bottom: @space-xl;
}

.stat-card {
  flex: 1;
  min-width: 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  transition: transform @animation-duration @animation-ease,
              box-shadow @animation-duration @animation-ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: @shadow-2;
}

.stat-card ::v-deep .ant-card-body {
  padding: @space-lg;
  width: 100%;
}

.stat-card ::v-deep .ant-statistic-title {
  font-size: @font-size-body;
  color: @text-color-secondary;
  margin-bottom: @space-sm;
}

.stat-card ::v-deep .ant-statistic-content {
  font-size: @font-size-h1;
  font-family: @font-family-data;
  letter-spacing: @letter-spacing-data;
}

.last-check-detail {
  font-size: @font-size-sm;
  color: @text-color-muted;
  margin-top: @space-xs;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

/* 统计图标 — 色彩角色 */
.stat-icon {
  font-size: 18px;
  margin-right: @space-xs;
}

.stat-icon--blue { color: @brand-primary; }
.stat-icon--green { color: @success-color; }
.stat-icon--amber { color: @warning-color; }
.stat-icon--red { color: @error-color; }
.stat-icon--purple { color: @accent-purple; }

/* 图表行 */
.chart-row {
  margin-bottom: @space-xl !important;
}

.chart-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}

.chart-card ::v-deep .ant-card-head {
  padding: @space-md @space-lg;
  min-height: auto;
  border-bottom: 1px solid @border-color-split;
}

.chart-card ::v-deep .ant-card-head-title {
  padding: @space-xs 0;
  font-size: @font-size-h3;
  font-weight: @font-weight-semibold;
  color: @text-color;
}

.chart-card ::v-deep .ant-card-body {
  padding: @space-lg;
}

/* 卡片标题指示条 */
.card-title-bar {
  display: inline-block;
  width: 3px;
  height: 14px;
  background: @brand-primary;
  border-radius: 2px;
  margin-right: @space-sm;
  vertical-align: middle;
}

/* 图表容器 */
.chart-box {
  width: 100%;
  height: 260px;
}

.chart-box--trend {
  height: 280px;
}


/* 表格卡片 */
.table-card {
  margin-bottom: @space-xl;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}

.table-card ::v-deep .ant-card-head {
  padding: @space-md @space-lg;
  min-height: auto;
  border-bottom: 1px solid @border-color-split;
}

.table-card ::v-deep .ant-card-head-title {
  padding: @space-xs 0;
  font-size: @font-size-h3;
  font-weight: @font-weight-semibold;
  color: @text-color;
}

.table-card ::v-deep .ant-card-body {
  padding: @space-lg;
}

/* vxe-table 表头样式（设计令牌） */
.table-card ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.table-card ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.empty-tip {
  text-align: center;
  color: @text-color-muted;
  padding: @space-2xl;
  font-size: @font-size-body;
}

/* 状态分布 / 整改模式分布（B2 新增） */
.status-dist {
  padding: @space-sm 0;
}

.status-dist__item {
  display: flex;
  align-items: center;
  gap: @space-sm;
  margin-bottom: @space-xs;
}

.status-dist__name {
  flex: 0 0 92px;
  font-size: @font-size-body;
  color: @text-color-secondary;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-dist__item ::v-deep .ant-progress {
  flex: 1 1 auto;
  margin-bottom: 0;
  line-height: 1;
}

.status-dist__count {
  flex: 0 0 52px;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
  color: @text-color;
  text-align: right;
}
</style>
