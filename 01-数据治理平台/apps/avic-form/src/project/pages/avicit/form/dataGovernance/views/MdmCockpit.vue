<template>
  <div class="mdm-cockpit">
    <!-- 顶部统计条：6 个核心指标 -->
    <div class="stat-strip">
      <div class="stat-chip" v-for="s in statCards" :key="s.key">
        <div class="sc-val" :style="{ color: s.color }">{{ s.value }}</div>
        <div class="sc-label">{{ s.label }}</div>
        <div v-if="s.hint" class="sc-hint">{{ s.hint }}</div>
      </div>
    </div>

    <!-- 各域健康度 -->
    <a-card :bordered="false" size="small" class="ck-card" title="各域健康度">
      <template slot="extra">
        <a-button size="small" icon="reload" :loading="loading" @click="loadCockpit">刷新</a-button>
      </template>
      <a-table
        :columns="domainColumns"
        :data-source="domainStats"
        :loading="loading"
        :pagination="false"
        row-key="domainId"
        size="small"
      >
        <template slot="goldenRateCell" slot-scope="text">
          <a-progress
            :percent="Number(text) || 0"
            size="small"
            :status="Number(text) >= 60 ? 'success' : 'normal'"
          />
        </template>
        <template slot="sourceCell" slot-scope="text, record">
          <span class="src-manual">{{ record.manualCount || 0 }} 手工</span>
          <span class="src-sep">/</span>
          <span class="src-collect">{{ record.collectedCount || 0 }} 采集</span>
        </template>
        <template slot="failCell" slot-scope="text">
          <a-tag v-if="Number(text) > 0" color="red">{{ text }}</a-tag>
          <span v-else class="ck-muted">0</span>
        </template>
        <template slot="lastUpdateCell" slot-scope="text">
          <span class="ck-muted">{{ text || '—' }}</span>
        </template>
      </a-table>
    </a-card>

    <!-- 两个分布图 -->
    <a-row :gutter="12">
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="ck-card" title="数据来源分布">
          <div ref="sourceChart" class="ck-chart"></div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card :bordered="false" size="small" class="ck-card" title="标签分布">
          <div ref="tagChart" class="ck-chart"></div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 趋势 -->
    <a-card :bordered="false" size="small" class="ck-card" title="近 30 天新增记录">
      <div ref="trendChart" class="ck-chart"></div>
    </a-card>

    <!-- 采集任务状态 -->
    <a-card :bordered="false" size="small" class="ck-card" title="采集任务状态">
      <a-table
        :columns="viewColumns"
        :data-source="sourceViews"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template slot="statusCell" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </template>
        <template slot="errCell" slot-scope="text">
          <a-tooltip v-if="text" :title="text">
            <span class="ck-err">{{ text }}</span>
          </a-tooltip>
          <span v-else class="ck-muted">—</span>
        </template>
      </a-table>
      <a-empty v-if="!sourceViews.length" description="暂无采集任务" />
    </a-card>
  </div>
</template>

<script>
import { get } from '../utils/request'
import * as echarts from 'echarts'

export default {
  name: 'MdmCockpit',
  data() {
    return {
      loading: false,
      overview: {},
      domainStats: [],
      sourceDistribution: [],
      tagDistribution: [],
      trend: [],
      sourceViews: [],
      charts: {}
    }
  },
  computed: {
    /** 顶部 6 个统计卡 */
    statCards() {
      const o = this.overview || {}
      return [
        { key: 'domains', label: '主数据域', value: o.totalDomains || 0, color: '#1890ff' },
        { key: 'records', label: '记录总数', value: o.totalRecords || 0, color: '#262626' },
        { key: 'golden', label: '黄金记录', value: o.totalGolden || 0, color: '#faad14' },
        {
          key: 'goldenRate',
          label: '黄金率',
          value: (o.goldenRate || 0) + '%',
          color: Number(o.goldenRate) >= 60 ? '#52c41a' : '#fa8c16'
        },
        {
          key: 'failed',
          label: '校验未通过',
          value: o.validationFailed || 0,
          color: Number(o.validationFailed) > 0 ? '#f5222d' : '#52c41a'
        },
        {
          key: 'collectRate',
          label: '采集占比',
          value: (o.collectRate || 0) + '%',
          color: '#722ed1',
          hint: o.syncAbnormal > 0 ? o.syncAbnormal + ' 个同步异常' : ''
        }
      ]
    },
    domainColumns() {
      return [
        { title: '域编码', dataIndex: 'domainCode', key: 'domainCode', width: 150 },
        { title: '域名称', dataIndex: 'domainName', key: 'domainName', width: 180 },
        { title: '记录数', dataIndex: 'recordCount', key: 'recordCount', width: 90, align: 'right' },
        { title: '黄金数', dataIndex: 'goldenCount', key: 'goldenCount', width: 90, align: 'right' },
        {
          title: '黄金率',
          dataIndex: 'goldenRate',
          key: 'goldenRate',
          width: 150,
          scopedSlots: { customRender: 'goldenRateCell' }
        },
        {
          title: '来源',
          key: 'source',
          width: 150,
          scopedSlots: { customRender: 'sourceCell' }
        },
        {
          title: '校验失败',
          dataIndex: 'validationFailed',
          key: 'validationFailed',
          width: 100,
          align: 'center',
          scopedSlots: { customRender: 'failCell' }
        },
        {
          title: '最近更新',
          dataIndex: 'lastUpdate',
          key: 'lastUpdate',
          width: 150,
          scopedSlots: { customRender: 'lastUpdateCell' }
        }
      ]
    },
    viewColumns() {
      return [
        { title: '视图名称', dataIndex: 'viewName', key: 'viewName', width: 220 },
        {
          title: '最近同步',
          dataIndex: 'lastSyncTime',
          key: 'lastSyncTime',
          width: 160
        },
        {
          title: '结果',
          dataIndex: 'lastSyncStatus',
          key: 'lastSyncStatus',
          width: 100,
          scopedSlots: { customRender: 'statusCell' }
        },
        { title: '同步行数', dataIndex: 'lastRowCount', key: 'lastRowCount', width: 100, align: 'right' },
        {
          title: '错误信息',
          dataIndex: 'lastSyncError',
          key: 'lastSyncError',
          scopedSlots: { customRender: 'errCell' }
        }
      ]
    }
  },
  mounted() {
    this.loadCockpit()
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    Object.keys(this.charts).forEach(k => {
      if (this.charts[k]) {
        this.charts[k].dispose()
      }
    })
    this.charts = {}
  },
  methods: {
    async loadCockpit() {
      this.loading = true
      try {
        const res = await get('/mdm/dashboard/cockpit', {}, { timeout: 30000 })
        const d = (res && res.data) || {}
        this.overview = d.overview || {}
        this.domainStats = d.domainStats || []
        this.sourceDistribution = d.sourceDistribution || []
        this.tagDistribution = d.tagDistribution || []
        this.trend = d.trend || []
        this.sourceViews = d.sourceViews || []
        this.$nextTick(() => {
          this.renderSourceChart()
          this.renderTagChart()
          this.renderTrendChart()
        })
      } catch (e) {
        this.overview = {}
        this.domainStats = []
        this.sourceDistribution = []
        this.tagDistribution = []
        this.trend = []
        this.sourceViews = []
      } finally {
        this.loading = false
      }
    },
    /** 数据来源分布（饼图） */
    renderSourceChart() {
      const el = this.$refs.sourceChart
      if (!el) return
      const chart = this.charts.source || (this.charts.source = echarts.init(el))
      const data = this.sourceDistribution.map(x => ({
        name: this.sourceText(x.source),
        value: Number(x.count) || 0
      }))
      chart.setOption(
        {
          tooltip: { trigger: 'item', formatter: '{b}: {c} 条 ({d}%)' },
          legend: { bottom: 0 },
          series: [
            {
              type: 'pie',
              radius: ['42%', '68%'],
              center: ['50%', '45%'],
              data: data.length ? data : [{ name: '暂无数据', value: 1, itemStyle: { color: '#f0f0f0' } }],
              label: { show: data.length > 0 }
            }
          ]
        },
        true
      )
    },
    /** 标签分布（横向柱状） */
    renderTagChart() {
      const el = this.$refs.tagChart
      if (!el) return
      const chart = this.charts.tag || (this.charts.tag = echarts.init(el))
      if (!this.tagDistribution.length) {
        chart.clear()
        chart.setOption(
          {
            title: {
              text: '暂无标签数据',
              left: 'center',
              top: 'middle',
              textStyle: { color: '#bfbfbf', fontSize: 13, fontWeight: 'normal' }
            }
          },
          true
        )
        return
      }
      const items = this.tagDistribution.slice(0, 10).reverse()
      chart.setOption(
        {
          grid: { left: 100, right: 30, top: 20, bottom: 30 },
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
          xAxis: { type: 'value' },
          yAxis: {
            type: 'category',
            data: items.map(x => x.tagName)
          },
          series: [
            {
              type: 'bar',
              data: items.map(x => ({
                value: Number(x.recordCount) || 0,
                itemStyle: { color: x.tagColor || '#1890ff' }
              })),
              barMaxWidth: 18,
              label: { show: true, position: 'right' }
            }
          ]
        },
        true
      )
    },
    /** 30 天新增趋势（折线） */
    renderTrendChart() {
      const el = this.$refs.trendChart
      if (!el) return
      const chart = this.charts.trend || (this.charts.trend = echarts.init(el))
      if (!this.trend.length) {
        chart.clear()
        chart.setOption(
          {
            title: {
              text: '近 30 天无新增记录',
              left: 'center',
              top: 'middle',
              textStyle: { color: '#bfbfbf', fontSize: 13, fontWeight: 'normal' }
            }
          },
          true
        )
        return
      }
      chart.setOption(
        {
          grid: { left: 50, right: 30, top: 24, bottom: 40 },
          tooltip: { trigger: 'axis' },
          xAxis: {
            type: 'category',
            data: this.trend.map(x => x.date),
            axisLabel: { rotate: 30, fontSize: 11 }
          },
          yAxis: { type: 'value', minInterval: 1 },
          series: [
            {
              type: 'line',
              smooth: true,
              areaStyle: { opacity: 0.15 },
              data: this.trend.map(x => Number(x.count) || 0),
              itemStyle: { color: '#1890ff' }
            }
          ]
        },
        true
      )
    },
    handleResize() {
      Object.keys(this.charts).forEach(k => {
        if (this.charts[k]) {
          this.charts[k].resize()
        }
      })
    },
    sourceText(s) {
      if (s === 'MANUAL') return '手工录入'
      if (s === 'COLLECT') return 'SQL 采集'
      if (s === 'IMPORT') return '批量导入'
      return s || '其他'
    },
    statusText(s) {
      if (!s) return '未同步'
      const v = String(s).toUpperCase()
      if (v === 'SUCCESS' || v === 'OK') return '成功'
      if (v === 'FAIL' || v === 'ERROR') return '失败'
      if (v === 'RUNNING') return '运行中'
      return s
    },
    statusColor(s) {
      if (!s) return ''
      const v = String(s).toUpperCase()
      if (v === 'SUCCESS' || v === 'OK') return 'green'
      if (v === 'FAIL' || v === 'ERROR') return 'red'
      if (v === 'RUNNING') return 'blue'
      return ''
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

.mdm-cockpit {
  padding: 12px 16px 24px;
  background: #f5f7fa;
  min-height: 100%;
}

/* 顶部统计条 */
.stat-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.stat-chip {
  flex: 1 1 150px;
  min-width: 130px;
  padding: 12px 14px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}
.sc-val {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.2;
}
.sc-label {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
.sc-hint {
  margin-top: 2px;
  font-size: 11px;
  color: #f5222d;
}

.ck-card {
  margin-bottom: 12px;
}
.ck-chart {
  height: 260px;
  width: 100%;
}

.src-manual {
  color: #1890ff;
}
.src-collect {
  color: #722ed1;
}
.src-sep {
  margin: 0 4px;
  color: #d9d9d9;
}
.ck-muted {
  color: #bfbfbf;
}
.ck-err {
  color: #f5222d;
  display: inline-block;
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
