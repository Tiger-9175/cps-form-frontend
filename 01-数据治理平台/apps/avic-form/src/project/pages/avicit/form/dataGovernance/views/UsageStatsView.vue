<template>
  <div class="usage-stats-page"><!-- 用量统计卡片 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="usage-card usage-card-calls">
          <a-statistic
            title="本月调用量"
            :value="stats.monthlyCalls"
            :value-style="{ color: '#1890ff' }"
          />
          <div class="usage-sub">日均 {{ stats.dailyAvg || 0 }} 次</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="usage-card usage-card-quota">
          <a-statistic
            title="剩余配额"
            :value="stats.remainingQuota"
            :value-style="{ color: stats.remainingQuota > 0 ? '#52c41a' : '#cf1322' }"
          />
          <div class="usage-sub">总额度 {{ stats.totalQuota || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="usage-card usage-card-success">
          <a-statistic
            title="成功率"
            :value="stats.successRate"
            :value-style="{ color: stats.successRate >= 99 ? '#52c41a' : '#cf1322' }"
            suffix="%"
          />
          <div class="usage-sub">失败 {{ stats.failedCount || 0 }} 次</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="usage-card usage-card-latency">
          <a-statistic
            title="平均耗时"
            :value="stats.avgLatency"
            :value-style="{ color: stats.avgLatency <= 500 ? '#52c41a' : '#fa8c16' }"
            suffix="ms"
          />
          <div class="usage-sub">超时 {{ stats.timeoutCount || 0 }} 次</div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 配额使用进度 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="配额使用进度">
      <a-row :gutter="24">
        <a-col :span="24">
          <div class="quota-bar">
            <div class="quota-label">
              <span>已用 {{ stats.usedQuota || 0 }} / 总额 {{ stats.totalQuota || 0 }}</span>
              <span class="quota-percent">{{ quotaPercent }}%</span>
            </div>
            <a-progress
              :percent="quotaPercent"
              :stroke-color="getQuotaProgressColor(quotaPercent)"
              :status="quotaPercent >= 90 ? 'exception' : 'active'"
            />
          </div>
        </a-col>
      </a-row>
    </a-card>

    <!-- 调用趋势图 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="调用趋势">
      <a-empty v-if="!trendData.length && !loading" description="暂无趋势数据" />
      <div v-else ref="trendChart" class="trend-chart" style="height: 320px;"></div>
    </a-card>

    <!-- 调用详细记录 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="调用记录">
      <a-table
        :columns="columns"
        :data-source="callRecords"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="handleTableChange"
      >
        <span slot="method" slot-scope="text, record">
          <a-tag :color="getMethodColor(record.method)">{{ record.method }}</a-tag>
        </span>
        <span slot="statusCode" slot-scope="text, record">
          <a-badge
            :status="record.statusCode >= 200 && record.statusCode < 300 ? 'success' : 'error'"
            :text="record.statusCode"
          />
        </span>
        <span slot="latency" slot-scope="text, record">
          <span :style="{ color: record.latency > 1000 ? '#cf1322' : '#333' }">
            {{ record.latency || 0 }} ms
          </span>
        </span>
        <span slot="callTime" slot-scope="text, record">
          {{ record.callTime || '-' }}
        </span>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { getOverview, getRecords, getQuota } from '../data/usageStatsService'
import chartResizeMixin from '@projectPages/avicit/form/dataGovernance/utils/chartResizeMixin'

export default {
  name: 'UsageStatsView',
  components: {},
  mixins: [chartResizeMixin],

  data() {
    return {
      loading: false,
      trendChart: null,
      period: 'MONTHLY',
      stats: {
        monthlyCalls: 0,
        dailyAvg: 0,
        remainingQuota: 0,
        totalQuota: 0,
        usedQuota: 0,
        successRate: 100,
        failedCount: 0,
        avgLatency: 0,
        timeoutCount: 0
      },
      callRecords: [],
      trendData: [],
      pagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      columns: [
        { title: 'API名称', dataIndex: 'apiName', key: 'apiName', width: 160, ellipsis: true },
        { title: '路径', dataIndex: 'apiPath', key: 'apiPath', width: 200, ellipsis: true },
        { title: '方法', key: 'method', width: 60, scopedSlots: { customRender: 'method' } },
        { title: '状态码', key: 'statusCode', width: 80, scopedSlots: { customRender: 'statusCode' } },
        { title: '耗时', key: 'latency', width: 80, scopedSlots: { customRender: 'latency' } },
        { title: '调用时间', key: 'callTime', width: 170, scopedSlots: { customRender: 'callTime' } },
        { title: '客户端IP', dataIndex: 'clientIp', key: 'clientIp', width: 130 }
      ]
    }
  },

  computed: {
    /**
     * 周期中文标签
     * @returns {string} 中文标签
     */
    periodLabel() {
      const map = { MONTHLY: '本月', QUARTERLY: '本季', YEARLY: '本年' }
      return map[this.period] || this.period
    },

    /**
     * 配额使用百分比
     * @returns {number} 百分比
     */
    quotaPercent() {
      if (!this.stats.totalQuota) return 0
      return Math.min(100, Math.round((this.stats.usedQuota / this.stats.totalQuota) * 100))
    }
  },

  created() {
    this.loadStats()
  },

  watch: {
    trendData: {
      handler() { this.$nextTick(() => this.renderTrendChart()) },
      deep: true
    }
  },

  beforeDestroy() {
    if (this.__resizeHandler) { window.removeEventListener('resize', this.__resizeHandler) }
    if (this.trendChart) { this.trendChart.dispose(); this.trendChart = null }
  },

  methods: {
    /**
     * V5.3: 渲染 ECharts 调用趋势图
     */
    renderTrendChart() {
      if (!this.$refs.trendChart || !this.trendData.length) return
      if (this.trendChart) this.trendChart.dispose()
      const chart = echarts.init(this.$refs.trendChart)
      this.trendChart = chart

      const dates = this.trendData.map(t => t.date)
      const calls = this.trendData.map(t => t.calls)
      const latencies = this.trendData.map(t => t.latency)

      chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['调用量', '平均耗时(ms)'], bottom: 0 },
        grid: { left: 50, right: 60, top: 20, bottom: 40 },
        xAxis: { type: 'category', data: dates, axisLabel: { rotate: 45, fontSize: 10 } },
        yAxis: [
          { type: 'value', name: '调用量', axisLabel: { formatter: v => v >= 1000 ? (v / 1000 + 'k') : v } },
          { type: 'value', name: 'ms', axisLabel: { formatter: v => v + 'ms' } }
        ],
        series: [
          { name: '调用量', type: 'line', data: calls, smooth: true, yAxisIndex: 0, lineStyle: { color: '#1890ff', width: 2 }, areaStyle: { color: 'rgba(24,144,255,0.1)' }, itemStyle: { color: '#1890ff' } },
          { name: '平均耗时(ms)', type: 'line', data: latencies, smooth: true, yAxisIndex: 1, lineStyle: { color: '#faad14', width: 2, type: 'dashed' }, itemStyle: { color: '#faad14' } }
        ]
      })

      this.__resizeHandler = () => { this.debouncedResizeSingle(chart) }
      window.addEventListener('resize', this.__resizeHandler)
    },

    /**
     * 加载用量统计
     * V3.8.0: 迁移到 usageStatsService 获取真实统计数据
     */
    async loadStats() {
      this.loading = true
      try {
        const overview = await getOverview({ period: this.period })
        const ov = overview.data || overview || {}

        this.stats = {
          monthlyCalls: ov.monthlyCalls || ov.totalCalls || 0,
          dailyAvg: ov.dailyAvg || 0,
          remainingQuota: Math.max(0, (ov.totalQuota || 0) - (ov.usedQuota || 0)),
          totalQuota: ov.totalQuota || 0,
          usedQuota: ov.usedQuota || 0,
          successRate: ov.successRate || 100,
          failedCount: ov.failedCount || 0,
          avgLatency: ov.avgLatency || 0,
          timeoutCount: ov.timeoutCount || 0
        }

        const recRes = await getRecords({
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        })
        const recData = recRes.data || recRes
        const records = Array.isArray(recData) ? recData : (recData.records || recData.data || [])
        this.callRecords = records
        this.pagination.total = recRes.total || records.length
      } catch (e) {
        this.$message.error('用量统计加载失败')
      } finally {
        this.loading = false
      }
    },

    /**
     * 表格分页变更
     * @param {Object} pag - 分页对象
     */
    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
    },

    /**
     * 获取配额进度条颜色
     * @param {number} percent - 使用百分比
     * @returns {Object} 颜色配置
     */
    getQuotaProgressColor(percent) {
      if (percent >= 90) return { '0%': '#cf1322', '100%': '#cf1322' }
      if (percent >= 70) return { '0%': '#fa8c16', '100%': '#fa8c16' }
      return { '0%': '#52c41a', '100%': '#1890ff' }
    },

    /**
     * 获取HTTP方法颜色
     * @param {string} method - HTTP方法
     * @returns {string} 颜色名称
     */
    getMethodColor(method) {
      const map = { GET: 'blue', POST: 'green', PUT: 'orange', DELETE: 'red' }
      return map[method] || 'default'
    }
  }
}
</script>

<style lang="less" scoped>
.usage-stats-page {
  padding: 0;

  .usage-card {
    .usage-sub {
      margin-top: 8px;
      font-size: 12px;
      color: #999;
    }

    &.usage-card-calls { border-left: 4px solid #1890ff; }
    &.usage-card-quota { border-left: 4px solid #52c41a; }
    &.usage-card-success { border-left: 4px solid #52c41a; }
    &.usage-card-latency { border-left: 4px solid #fa8c16; }
  }

  .quota-bar {
    .quota-label {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 13px;
      color: #555;
    }

    .quota-percent {
      font-weight: 600;
      color: #1a1a2e;
    }
  }

  .trend-chart {
    width: 100%;
  }
}
</style>
