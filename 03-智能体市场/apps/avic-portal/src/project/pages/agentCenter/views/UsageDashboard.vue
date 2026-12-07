<template>
  <div class="usage-dashboard" :class="{ 'ud-standalone': standalone }">
    <!-- 独立子菜单页头：抽屉里不显示，避免重复标题 -->
    <div v-if="standalone" class="ud-page-head">
      <div>
        <div class="ud-page-title">用量看板</div>
        <div class="ud-page-sub">谁在用、用得怎么样、哪里出了问题 —— 数据源为调用日志与行为事件</div>
      </div>
    </div>

    <!-- 筛选区：时间 / 智能体 / 渠道 / 结果 -->
    <div class="ud-toolbar">
      <div class="ud-filters">
        <a-radio-group :value="days" button-style="solid" size="small" @change="onDaysChange">
          <a-radio-button :value="7">近 7 天</a-radio-button>
          <a-radio-button :value="14">近 14 天</a-radio-button>
          <a-radio-button :value="30">近 30 天</a-radio-button>
        </a-radio-group>
        <a-select
          v-model="agentId"
          size="small"
          style="width: 190px"
          allow-clear
          placeholder="全部智能体"
          @change="reload"
        >
          <a-select-option v-for="a in agents" :key="a.id" :value="a.id">{{ a.agentName }}</a-select-option>
        </a-select>
        <a-select v-model="deptId" size="small" style="width: 170px" allow-clear placeholder="全部单位" @change="reload">
          <a-select-option v-for="d in byDept" :key="d.deptId" :value="d.deptId">
            {{ d.deptName }}（{{ d.total }}）
          </a-select-option>
        </a-select>
        <a-select v-model="channel" size="small" style="width: 150px" allow-clear placeholder="全部渠道" @change="reload">
          <a-select-option value="CHAT">平台内对话</a-select-option>
          <a-select-option value="BLOCKING">阻塞对话</a-select-option>
          <a-select-option value="IFRAME">地址模式</a-select-option>
        </a-select>
        <a-select v-model="status" size="small" style="width: 120px" allow-clear placeholder="全部结果" @change="reload">
          <a-select-option value="SUCCESS">成功</a-select-option>
          <a-select-option value="FAIL">失败</a-select-option>
        </a-select>
      </div>
      <div class="ud-actions">
        <a-button size="small" icon="file-text" :loading="weeklyLoading" @click="openWeekly">生成周报</a-button>
        <a-button size="small" icon="download" :loading="exporting" @click="exportCsv">导出明细</a-button>
        <a-button size="small" icon="reload" :loading="loading" @click="reload">刷新</a-button>
      </div>
    </div>

    <a-spin :spinning="loading">
      <!-- 口径说明：避免把「打开页面」误读成「对话次数」 -->
      <div class="ud-scope">
        统计口径：仅统计对话调用（CHAT / BLOCKING）{{ rangeText }}；
        地址模式（IFRAME）打开 <b>{{ overview.iframeCount || 0 }}</b> 次，不计入成功率。
      </div>

      <!-- 下钻状态条：点击单位/智能体后出现，可一键返回全量 -->
      <div v-if="drillText" class="ud-drill">
        <span>当前下钻：{{ drillText }}</span>
        <a-button type="link" size="small" @click="clearDrill">返回全部</a-button>
      </div>

      <!-- 概览指标卡（响应式：窄屏 2/行，宽屏 6/行） -->
      <a-row :gutter="12" class="ud-cards">
        <a-col :xs="12" :sm="8" :md="8" :xl="4" v-for="(c, i) in cards" :key="c.key">
          <div
            class="ud-card"
            :class="'ud-card--' + c.key"
            :style="{ animationDelay: (i * 70) + 'ms' }"
          >
            <div class="ud-card-top">
              <span class="ud-card-label">{{ c.label }}</span>
              <a-icon :type="c.icon" class="ud-card-icon" />
            </div>
            <div class="ud-card-value">
              {{ c.value }}<span v-if="c.unit" class="ud-card-unit">{{ c.unit }}</span>
            </div>
            <div v-if="c.hint" class="ud-card-hint">{{ c.hint }}</div>
          </div>
        </a-col>
      </a-row>

      <!-- 单位维度（可下钻） + 时段热力图 -->
      <a-row :gutter="12">
        <a-col :span="10">
          <div class="ud-section">
            <div class="ud-section-title">
              单位维度
              <span class="ud-title-tip">点击单位可下钻到该单位的人与智能体</span>
            </div>
            <div
              v-for="(d, i) in byDept"
              :key="'dp' + i"
              class="ud-fail-row ud-clickable"
              @click="drillDept(d)"
            >
              <div class="ud-fail-head">
                <span>{{ d.deptName }}</span>
                <span class="ud-fail-num">{{ d.total }} 次 · {{ d.userCount }} 人</span>
              </div>
              <div class="ud-rank-bar">
                <div class="ud-rank-fill ud-rank-fill-blue" :style="{ width: pct(d.total, byDept) + '%' }"></div>
              </div>
              <div class="ud-rank-sub">成功率 {{ rateOf(d) }}% · 覆盖 {{ d.agentCount }} 个智能体</div>
            </div>
            <div v-if="!loading && !byDept.length" class="ud-empty">区间内无调用</div>
          </div>
        </a-col>
        <a-col :span="14">
          <div class="ud-section">
            <div class="ud-section-title">使用时段热力图（周一 ~ 周日 × 小时）</div>
            <div v-show="heatmap.length" ref="heatChart" class="ud-chart ud-heat"></div>
            <div v-if="!loading && !heatmap.length" class="ud-empty">暂无时段数据</div>
          </div>
        </a-col>
      </a-row>

      <!-- 漏斗 / 留存 / 告警 -->
      <a-row :gutter="12">
        <a-col :span="9">
          <div class="ud-section">
            <div class="ud-section-title">
              转化漏斗
              <span class="ud-title-tip">按去重人数计算，首步 100%</span>
            </div>
            <div v-for="(f, i) in funnel" :key="'fn' + i" class="ud-funnel-row">
              <div class="ud-fail-head">
                <span>{{ i + 1 }}. {{ f.label }}</span>
                <span class="ud-fail-num">{{ f.users }} 人 · {{ f.rate }}%</span>
              </div>
              <div class="ud-rank-bar">
                <div class="ud-rank-fill" :style="{ width: Math.max(2, f.rate) + '%' }"></div>
              </div>
              <div class="ud-rank-sub">
                次数 {{ f.total }}
                <span v-if="i > 0"> · 流失 {{ f.dropRate }}%</span>
              </div>
            </div>
            <div v-if="!loading && !funnel.length" class="ud-empty">暂无事件数据（三期上线后开始积累）</div>
          </div>
        </a-col>
        <a-col :span="7">
          <div class="ud-section">
            <div class="ud-section-title">
              用户留存
              <span class="ud-title-tip" v-if="retention.sampleEnough === false">样本不足，仅作参考</span>
            </div>
            <div class="ud-retention">
              <div class="ud-ret-item">
                <div class="ud-ret-num">{{ retention.d1 || 0 }}%</div>
                <div class="ud-ret-label">次日留存</div>
              </div>
              <div class="ud-ret-item">
                <div class="ud-ret-num">{{ retention.d7 || 0 }}%</div>
                <div class="ud-ret-label">7 日留存</div>
              </div>
              <div class="ud-ret-item">
                <div class="ud-ret-num">{{ retention.d30 || 0 }}%</div>
                <div class="ud-ret-label">30 日留存</div>
              </div>
            </div>
            <div class="ud-rank-sub">队列人数 {{ retention.size || 0 }}（窗口内首日活跃）</div>
            <div class="ud-note">{{ retention.note }}</div>
          </div>
        </a-col>
        <a-col :span="8">
          <div class="ud-section">
            <div class="ud-section-title">
              待处理告警
              <span class="ud-title-tip">{{ alerts.length }} 条</span>
            </div>
            <div v-for="(a, i) in alerts.slice(0, 6)" :key="'al' + i" class="ud-alert">
              <a-tag :color="a.level === 'HIGH' ? 'red' : 'orange'" size="small">
                {{ a.level === 'HIGH' ? '高' : '中' }}
              </a-tag>
              <span class="ud-alert-text"><b>{{ a.target }}</b>：{{ a.message }}</span>
            </div>
            <div v-if="!loading && !alerts.length" class="ud-empty">暂无告警，运行状态良好</div>
          </div>
        </a-col>
      </a-row>

      <!-- 趋势 + 失败归因 -->
      <a-row :gutter="12">
        <a-col :span="16">
          <div class="ud-section">
            <div class="ud-section-title">调用趋势（成功/失败 + 成功率）</div>
            <div v-show="trend.length" ref="trendChart" class="ud-chart"></div>
            <div v-if="!loading && !trend.length" class="ud-empty">暂无调用数据</div>
          </div>
        </a-col>
        <a-col :span="8">
          <div class="ud-section">
            <div class="ud-section-title">失败归因</div>
            <div v-for="(f, i) in failCategories" :key="'fc' + i" class="ud-fail-row">
              <div class="ud-fail-head">
                <span>
                  <a-tag :color="f.platform ? 'red' : 'orange'" size="small">
                    {{ f.platform ? '平台' : '业务' }}
                  </a-tag>
                  {{ f.label || f.category }}
                </span>
                <span class="ud-fail-num">{{ f.count }} 次</span>
              </div>
              <div class="ud-rank-bar">
                <div
                  class="ud-rank-fill"
                  :class="f.platform ? 'ud-rank-fill-red' : 'ud-rank-fill-orange'"
                  :style="{ width: pct(f.count, failCategories) + '%' }"
                ></div>
              </div>
            </div>
            <div v-if="!loading && !failCategories.length" class="ud-empty">区间内无失败调用</div>
          </div>
        </a-col>
      </a-row>

      <!-- 智能体健康分 + 多轮深度 -->
      <a-row :gutter="12">
        <a-col :span="15">
          <div class="ud-section">
            <div class="ud-section-title">
              智能体健康分
              <span class="ud-title-tip">成功率 50% + P95 延迟 30% + 满意度 20%，低分优先处理</span>
            </div>
            <a-table
              v-if="agentHealth.length"
              :columns="healthColumns"
              :data-source="agentHealth"
              :pagination="false"
              size="small"
              row-key="agentId"
              :scroll="{ x: 860 }"
            >
              <span slot="agentName" slot-scope="t, r">{{ t || ('智能体 #' + r.agentId) }}</span>
              <span slot="successRate" slot-scope="t">{{ formatNum(t, 1) }}%</span>
              <span slot="p95CostMs" slot-scope="t">{{ t }} ms</span>
              <span slot="ttft" slot-scope="t">{{ Number(t) > 0 ? t + ' ms' : '-' }}</span>
              <span slot="rating" slot-scope="t, r">
                {{ r.rating ? r.rating : '-' }}
                <span v-if="!r.ratingSampleEnough" class="ud-sample">样本不足</span>
              </span>
              <span slot="score" slot-scope="t" class="ud-score-cell">
                <span class="ud-score-num" :style="{ color: scoreColor(t) }">{{ t }}</span>
                <span class="ud-score-bar">
                  <span class="ud-score-fill" :style="{ width: (Number(t) || 0) + '%', background: scoreColor(t) }"></span>
                </span>
              </span>
              <span slot="level" slot-scope="t">
                <a-tag :color="levelColor(t)" size="small">{{ levelText(t) }}</a-tag>
              </span>
            </a-table>
            <div v-if="!loading && !agentHealth.length" class="ud-empty">暂无数据</div>
          </div>
        </a-col>
        <a-col :span="9">
          <div class="ud-section">
            <div class="ud-section-title">
              多轮深度
              <span class="ud-title-tip">会话 {{ depth.convTotal || 0 }} 个 · 平均 {{ depth.avgMsgs || 0 }} 条</span>
            </div>
            <div v-for="(b, i) in depth.buckets" :key="'dp' + i" class="ud-fail-row">
              <div class="ud-fail-head">
                <span>{{ b.label }} 条消息</span>
                <span class="ud-fail-num">{{ b.convCount }} 个会话</span>
              </div>
              <div class="ud-rank-bar">
                <div class="ud-rank-fill ud-rank-fill-blue" :style="{ width: pct(b.convCount, depth.buckets) + '%' }"></div>
              </div>
            </div>
            <div v-if="!loading && !depth.buckets.length" class="ud-empty">区间内无会话</div>

            <div class="ud-section-title" style="margin-top: 18px">渠道分布</div>
            <div class="ud-channels">
              <div v-for="c in channels" :key="c.channel" class="ud-channel">
                <span class="ud-channel-name">{{ channelText(c.channel) }}</span>
                <span class="ud-channel-num">{{ c.total }} 次</span>
                <span class="ud-channel-fail">失败 {{ c.fail }}</span>
              </div>
            </div>
            <div v-if="!loading && !channels.length" class="ud-empty">暂无数据</div>
          </div>
        </a-col>
      </a-row>

      <!-- Top 用户 + 最近失败 -->
      <a-row :gutter="12">
        <a-col :span="10">
          <div class="ud-section">
            <div class="ud-section-title">Top 用户</div>
            <div v-for="(u, i) in topUsers" :key="'us' + i" class="ud-rank">
              <div class="ud-rank-head">
                <span class="ud-rank-name">{{ i + 1 }}. {{ u.userName || u.userId || '未识别用户' }}</span>
                <span class="ud-rank-num">{{ u.total }} 次</span>
              </div>
              <div class="ud-rank-bar">
                <div class="ud-rank-fill ud-rank-fill-blue" :style="{ width: pct(u.total, topUsers) + '%' }"></div>
              </div>
              <div class="ud-rank-sub">成功 {{ u.success }} · 失败 {{ u.fail }} · 最近 {{ u.lastUse || '-' }}</div>
            </div>
            <div v-if="!loading && !topUsers.length" class="ud-empty">暂无数据</div>
          </div>
        </a-col>
        <a-col :span="14">
          <div class="ud-section">
            <div class="ud-section-title">
              最近失败（排障）
              <a v-if="recentFails.length > 5" class="ud-more" @click="showAllFails">
                查看全部 {{ recentFails.length }} 条
              </a>
            </div>
            <a-table
              v-if="recentFails.length"
              :columns="failColumns"
              :data-source="recentFails.slice(0, 5)"
              :pagination="false"
              size="small"
              :row-key="recordRowKey"
              :scroll="{ x: 820 }"
            >
              <span slot="errorMsg" slot-scope="t">
                <a-tooltip :title="t" placement="topLeft">
                  <span class="ud-err">{{ errorText(t) }}</span>
                </a-tooltip>
              </span>
              <span slot="channel" slot-scope="t">{{ channelText(t) }}</span>
            </a-table>
            <div v-if="!loading && !recentFails.length" class="ud-empty">区间内无失败调用</div>
          </div>
        </a-col>
      </a-row>

      <!-- 明细表：服务端分页 + 导出 -->
      <div class="ud-section" ref="recordsSection">
        <div class="ud-section-title">
          调用明细
          <span class="ud-title-tip">共 {{ recordsTotal }} 条</span>
        </div>
        <a-table
          :columns="recordColumns"
          :data-source="records"
          :loading="recordsLoading"
          :pagination="recordPagination"
          size="small"
          :row-key="recordRowKey"
          :scroll="{ x: 1100 }"
          @change="onTableChange"
        >
          <span slot="status" slot-scope="t">
            <a-tag :color="t === 'SUCCESS' ? 'green' : 'red'" size="small">
              {{ t === 'SUCCESS' ? '成功' : '失败' }}
            </a-tag>
          </span>
          <span slot="channel" slot-scope="t">{{ channelText(t) }}</span>
          <span slot="errorMsg" slot-scope="t">
            <a-tooltip :title="t" placement="topLeft">
              <span class="ud-err">{{ errorText(t) }}</span>
            </a-tooltip>
          </span>
        </a-table>
      </div>
    </a-spin>

    <!-- 周报：可直接复制进汇报材料 -->
    <a-modal v-model="weeklyVisible" title="用量周报" :footer="null" width="660">
      <div class="ud-weekly">
        <div v-for="(l, i) in weeklyLines" :key="'wl' + i" class="ud-weekly-line">{{ l }}</div>
      </div>
      <div class="ud-weekly-foot">
        <a-button size="small" icon="copy" @click="copyWeekly">复制文本</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script>
import agentService from '../data/agentService'
import * as echarts from 'echarts'

/**
 * 智能体用量看板（管理端）
 *
 * 数据源：GET /api/form/agent-market/stats（+ /stats/records、/stats/export）
 * 由 DG_AGENT_INVOKE_LOG 聚合，口径：仅对话调用（剔除 IFRAME 打开事件）。
 */
export default {
  name: 'UsageDashboard',
  props: {
    /** 独立子菜单页模式：显示页头与更宽的内容区；抽屉内保持紧凑 */
    standalone: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      loading: false,
      exporting: false,
      days: 7,
      agentId: undefined,
      channel: undefined,
      status: undefined,
      deptId: undefined,
      agents: [],
      range: {},
      scope: {},
      overview: {},
      trend: [],
      failCategories: [],
      byDept: [],
      heatmap: [],
      heatChart: null,
      funnel: [],
      retention: {},
      alerts: [],
      forecast: [],
      weeklyVisible: false,
      weeklyLoading: false,
      weeklyLines: [],
      weeklyRange: {},
      agentHealth: [],
      depth: { buckets: [], convTotal: 0, msgTotal: 0, avgMsgs: 0 },
      topUsers: [],
      channels: [],
      recentFails: [],
      chart: null,
      records: [],
      recordsTotal: 0,
      recordsLoading: false,
      pageNum: 1,
      pageSize: 10,
      healthColumns: [
        { title: '智能体', dataIndex: 'agentName', scopedSlots: { customRender: 'agentName' } },
        { title: '调用', dataIndex: 'total', width: 70 },
        { title: '成功率', dataIndex: 'successRate', width: 90, scopedSlots: { customRender: 'successRate' } },
        { title: 'P95', dataIndex: 'p95CostMs', width: 90, scopedSlots: { customRender: 'p95CostMs' } },
        { title: '首字', dataIndex: 'avgTtftMs', width: 80, scopedSlots: { customRender: 'ttft' } },
        { title: '评分', dataIndex: 'rating', width: 110, scopedSlots: { customRender: 'rating' } },
        { title: '健康分', dataIndex: 'score', width: 130, scopedSlots: { customRender: 'score' } },
        { title: '状态', dataIndex: 'level', width: 80, scopedSlots: { customRender: 'level' } }
      ],
      recordColumns: [
        { title: '时间', dataIndex: 'createTime', width: 150 },
        { title: '智能体', dataIndex: 'agentName', width: 150 },
        { title: '用户', dataIndex: 'userName', width: 100 },
        { title: '单位', dataIndex: 'deptName', width: 130 },
        { title: '渠道', dataIndex: 'channel', width: 120, scopedSlots: { customRender: 'channel' } },
        { title: '结果', dataIndex: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '耗时', dataIndex: 'costMs', width: 90 },
        { title: '失败原因', dataIndex: 'errorMsg', scopedSlots: { customRender: 'errorMsg' } }
      ],
      failColumns: [
        { title: '时间', dataIndex: 'createTime', width: 150 },
        { title: '智能体', dataIndex: 'agentName', width: 150 },
        { title: '用户', dataIndex: 'userName', width: 100 },
        { title: '渠道', dataIndex: 'channel', width: 120, scopedSlots: { customRender: 'channel' } },
        { title: '失败原因', dataIndex: 'errorMsg', width: 320, scopedSlots: { customRender: 'errorMsg' } }
      ]
    }
  },
  computed: {
    cards() {
      const o = this.overview || {}
      return [
        { key: 'total', label: '对话调用', icon: 'message', value: Number(o.total || 0), unit: ' 次', hint: '打开地址 ' + Number(o.iframeCount || 0) + ' 次' },
        { key: 'rate', label: '成功率', icon: 'check-circle', value: this.formatNum(o.successRate, 1), unit: ' %', hint: '失败 ' + Number(o.failCount || 0) + ' 次' },
        { key: 'p50', label: 'P50 耗时', icon: 'clock-circle', value: Number(o.p50CostMs || 0), unit: ' ms', hint: '中位数，抗长尾' },
        { key: 'p95', label: 'P95 耗时', icon: 'dashboard', value: Number(o.p95CostMs || 0), unit: ' ms', hint: '95% 请求在此以内' },
        { key: 'users', label: '活跃用户', icon: 'team', value: Number(o.userCount || 0), unit: ' 人', hint: '覆盖 ' + Number(o.agentCount || 0) + ' 个智能体' },
        {
          key: 'avg',
          label: '平均耗时',
          icon: 'hourglass',
          value: Number(o.avgCostMs || 0),
          unit: ' ms',
          hint: Number(o.avgTtftMs || 0) > 0 ? '首字均值 ' + Number(o.avgTtftMs) + ' ms' : '暂无首字数据'
        }
      ]
    },
    rangeText() {
      const r = this.range || {}
      return r.startDate ? `（${r.startDate} ~ ${r.endDate}）` : ''
    },
    /** 下钻提示：把当前生效的单位/智能体条件写清楚，避免用户忘了自己处在局部视图 */
    drillText() {
      const parts = []
      if (this.deptId) {
        const d = this.byDept.find(x => x.deptId === this.deptId)
        parts.push('单位：' + ((d && d.deptName) || this.deptId))
      }
      if (this.agentId) {
        const a = this.agents.find(x => x.id === this.agentId)
        parts.push('智能体：' + ((a && a.agentName) || this.agentId))
      }
      return parts.join(' · ')
    },
    recordPagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.recordsTotal,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: total => `共 ${total} 条`
      }
    }
  },
  mounted() {
    this.loadAgents()
    this.reload()
    window.addEventListener('resize', this.resizeChart)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeChart)
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
    if (this.heatChart) {
      this.heatChart.dispose()
      this.heatChart = null
    }
  },
  methods: {
    query() {
      const q = { days: this.days }
      if (this.agentId) q.agentId = this.agentId
      if (this.deptId) q.deptId = this.deptId
      if (this.channel) q.channel = this.channel
      if (this.status) q.status = this.status
      return q
    },
    async loadAgents() {
      try {
        const res = await agentService.list({ pageNum: 1, pageSize: 200 })
        this.agents = (res && res.data) || []
      } catch (e) {
        this.agents = []
      }
    },
    async reload() {
      this.pageNum = 1
      await this.load()
      this.loadRecords()
    },
    async load() {
      this.loading = true
      try {
        const res = await agentService.stats(this.query())
        const d = (res && res.data) || {}
        this.range = d.range || {}
        this.scope = d.scope || {}
        this.overview = d.overview || {}
        this.trend = d.trend || []
        this.failCategories = d.failCategories || []
        this.byDept = d.byDept || []
        this.heatmap = d.heatmap || []
        this.funnel = d.funnel || []
        this.retention = d.retention || {}
        this.alerts = d.alerts || []
        this.forecast = d.forecast || []
        this.agentHealth = d.agents || d.agentHealth || []
        this.depth = d.conversationDepth || { buckets: [], convTotal: 0, msgTotal: 0, avgMsgs: 0 }
        this.topUsers = d.topUsers || []
        this.channels = d.channels || []
        this.recentFails = d.recentFails || []
        this.$nextTick(() => {
          this.renderChart()
          this.renderHeatmap()
        })
      } catch (e) {
        /* request.js 已统一提示 */
      } finally {
        this.loading = false
      }
    },
    async loadRecords() {
      this.recordsLoading = true
      try {
        const res = await agentService.statsRecords(Object.assign(this.query(), {
          pageNum: this.pageNum,
          pageSize: this.pageSize
        }))
        const d = (res && res.data) || {}
        this.records = d.items || []
        this.recordsTotal = Number(d.total || 0)
      } catch (e) {
        this.records = []
        this.recordsTotal = 0
      } finally {
        this.recordsLoading = false
      }
    },
    onDaysChange(e) {
      this.days = e.target.value
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.loadRecords()
    },
    async exportCsv() {
      this.exporting = true
      try {
        const res = await agentService.statsExport(this.query())
        const rows = (res && res.data) || []
        if (!rows.length) {
          this.$message.warning('当前条件下没有可导出的数据')
          return
        }
        const header = ['时间', '智能体', '用户', '渠道', '结果', '耗时(ms)', '失败原因']
        const lines = rows.map(r => [
          r.createTime,
          r.agentName,
          r.userName,
          this.channelText(r.channel),
          r.status === 'SUCCESS' ? '成功' : '失败',
          r.costMs,
          (r.errorMsg || '').replace(/[\r\n,]/g, ' ')
        ])
        const csv = [header].concat(lines)
          .map(cols => cols.map(c => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(','))
          .join('\r\n')
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `智能体用量明细_${(this.range.startDate || '')}_${(this.range.endDate || '')}.csv`
        link.click()
        URL.revokeObjectURL(link.href)
      } catch (e) {
        /* request.js 已统一提示 */
      } finally {
        this.exporting = false
      }
    },
    /**
     * 错误文本「人话化」：Dify 返回的 JSON 只取 message，
     * 并去掉后端追加的「（目标地址：…）」，避免长串把表格撑爆。
     */
    errorText(raw) {
      if (!raw) return '-'
      let text = String(raw)
      const m = text.match(/"message"\s*:\s*"([^"]*)"/)
      if (m && m[1]) {
        text = m[1]
      }
      text = text.replace(/（目标地址：[\s\S]*?）/g, '').trim()
      return text.length > 120 ? text.slice(0, 120) + '…' : text
    },
    /** 最近失败「查看全部」：切到失败筛选并滚到明细表 */
    showAllFails() {
      this.status = 'FAIL'
      this.reload()
      this.$nextTick(() => {
        const el = this.$refs.recordsSection
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    },
    /** 生成周报（文本结论，可直接贴进周会材料） */
    async openWeekly() {
      this.weeklyLoading = true
      try {
        const res = await agentService.statsWeekly({ days: this.days })
        const d = (res && res.data) || {}
        this.weeklyLines = d.lines || []
        this.weeklyRange = d.range || {}
        this.weeklyVisible = true
      } catch (e) {
        /* request.js 已统一提示 */
      } finally {
        this.weeklyLoading = false
      }
    },
    async copyWeekly() {
      const text = this.weeklyLines.join('\n')
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          const el = document.createElement('textarea')
          el.value = text
          document.body.appendChild(el)
          el.select()
          document.execCommand('copy')
          document.body.removeChild(el)
        }
        this.$message.success('已复制')
      } catch (e) {
        this.$message.warning('复制失败，请手动选择文本')
      }
    },
    /** 单位下钻：点击单位条形 → 锁定该单位（再点一次取消） */
    drillDept(d) {
      if (!d || !d.deptId) return
      this.deptId = this.deptId === d.deptId ? undefined : d.deptId
      this.reload()
    },
    /** 清除下钻：回到全量视图（保留时间范围） */
    clearDrill() {
      this.deptId = undefined
      this.agentId = undefined
      this.reload()
    },
    /** 成功率 = 成功 / 总数（列表里没有 successRate 字段时现算） */
    rateOf(row) {
      const total = Number((row && row.total) || 0)
      const success = Number((row && row.success) || 0)
      return total > 0 ? ((success * 100) / total).toFixed(1) : '0.0'
    },
    /** 排名条宽度：以该组最大值为基准，最小 4% 保证可见 */
    pct(n, list) {
      const nums = (list || []).map(x => Number((x && (x.total != null ? x.total : x.count != null ? x.count : x.convCount)) || 0))
      const max = Math.max(1, ...nums)
      const p = Math.round((Number(n || 0) * 100) / max)
      return Math.max(4, p)
    },
    formatNum(n, digits) {
      const v = Number(n || 0)
      return digits ? v.toFixed(digits) : v
    },
    /** 表格行键：同一秒可能有多条调用，用「时间+智能体+耗时」组合避免主键重复 */
    recordRowKey(r) {
      return [r.createTime, r.agentId, r.costMs, r.channel].join('-')
    },
    channelText(c) {
      const map = { CHAT: '平台内对话', BLOCKING: '阻塞对话', IFRAME: '地址模式(IFRAME)', UNKNOWN: '未知' }
      return map[c] || c || '未知'
    },
    scoreColor(v) {
      const n = Number(v) || 0
      return n >= 80 ? '#52c41a' : n >= 60 ? '#faad14' : '#ff4d4f'
    },
    levelText(level) {
      return { GOOD: '良好', WATCH: '关注', RISK: '待优化' }[level] || level
    },
    levelColor(level) {
      return { GOOD: 'green', WATCH: 'orange', RISK: 'red' }[level] || 'default'
    },
    renderChart() {
      if (!this.$refs.trendChart) return
      if (!this.chart) {
        this.chart = echarts.init(this.$refs.trendChart)
      }
      const histDays = this.trend.map(t => t.day)
      const ok = this.trend.map(t => Number(t.success || 0))
      const fail = this.trend.map(t => Number(t.fail || 0))
      const rate = this.trend.map(t => Number(t.successRate || 0))
      // 预测：与历史最后一点衔接，虚线展示
      const fc = this.forecast || []
      const days = histDays.concat(fc.map(f => f.day))
      const forecastData = new Array(Math.max(0, histDays.length - 1)).fill(null)
      if (histDays.length) {
        forecastData.push(Number(this.trend[this.trend.length - 1].total || 0))
      }
      fc.forEach(f => forecastData.push(Number(f.value || 0)))
      while (forecastData.length < days.length) forecastData.push(null)
      this.chart.setOption(
        {
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
          legend: { data: ['成功', '失败', '成功率', '预测调用量'], right: 0, top: 0 },
          grid: { left: 8, right: 8, top: 32, bottom: 8, containLabel: true },
          xAxis: { type: 'category', data: days, axisLabel: { color: '#8c8c8c', fontSize: 11 } },
          yAxis: [
            { type: 'value', minInterval: 1, axisLabel: { color: '#8c8c8c', fontSize: 11 } },
            {
              type: 'value',
              min: 0,
              max: 100,
              axisLabel: { color: '#8c8c8c', fontSize: 11, formatter: '{value}%' },
              splitLine: { show: false }
            }
          ],
          series: [
            { name: '成功', type: 'bar', stack: 'total', barMaxWidth: 26, data: ok, itemStyle: { color: '#52c41a' } },
            { name: '失败', type: 'bar', stack: 'total', barMaxWidth: 26, data: fail, itemStyle: { color: '#ff4d4f' } },
            {
              name: '成功率',
              type: 'line',
              yAxisIndex: 1,
              smooth: true,
              symbolSize: 6,
              data: rate,
              itemStyle: { color: '#722ed1' },
              lineStyle: { width: 2 }
            },
            {
              name: '预测调用量',
              type: 'line',
              smooth: true,
              symbol: 'none',
              data: forecastData,
              itemStyle: { color: '#faad14' },
              lineStyle: { type: 'dashed', width: 2, color: '#faad14' }
            }
          ]
        },
        true
      )
    },
    /** 时段热力图：x=小时(0-23)、y=周一~周日，颜色深浅表示调用量 */
    renderHeatmap() {
      if (!this.$refs.heatChart) return
      if (!this.heatChart) {
        this.heatChart = echarts.init(this.$refs.heatChart)
      }
      const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      const data = []
      let max = 0
      this.heatmap.forEach(item => {
        const w = Number(item.weekday)
        const h = Number(item.hour)
        const v = Number(item.total || 0)
        if (w >= 0 && w <= 6) {
          data.push([h, w, v])
          if (v > max) max = v
        }
      })
      this.heatChart.setOption(
        {
          tooltip: {
            position: 'top',
            formatter: p => `${weekdays[p.value[1]]} ${String(p.value[0]).padStart(2, '0')}:00<br/>${p.value[2]} 次`
          },
          grid: { left: 8, right: 12, top: 12, bottom: 8, containLabel: true },
          xAxis: {
            type: 'category',
            data: Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')),
            splitArea: { show: true },
            axisLabel: { color: '#8c8c8c', fontSize: 10, interval: 1 }
          },
          yAxis: {
            type: 'category',
            data: weekdays,
            splitArea: { show: true },
            axisLabel: { color: '#8c8c8c', fontSize: 11 }
          },
          visualMap: {
            min: 0,
            max: Math.max(1, max),
            calculable: false,
            orient: 'horizontal',
            left: 'right',
            bottom: 0,
            itemWidth: 10,
            itemHeight: 60,
            textStyle: { fontSize: 10 },
            inRange: { color: ['#f4f0fc', '#c9b6f5', '#8f6ede', '#5c2fb5'] }
          },
          series: [
            {
              type: 'heatmap',
              data,
              itemStyle: { borderColor: '#fff', borderWidth: 2 },
              emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0,0,0,0.25)' } }
            }
          ]
        },
        true
      )
    },
    resizeChart() {
      if (this.chart) this.chart.resize()
      if (this.heatChart) this.heatChart.resize()
    }
  }
}
</script>

<style scoped>
.usage-dashboard {
  padding-bottom: 8px;
}
/* ===== 独立子菜单页（全宽） ===== */
.ud-standalone {
  padding: 16px 24px 24px;
  max-width: 1440px;
  margin: 0 auto;
  background: #fff;
  min-height: calc(100vh - 48px);
  box-sizing: border-box;
  animation: ud-fade-in 0.3s ease both;
}
.ud-page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 14px;
  padding: 14px 18px;
  border: 1px solid #f3e8ff;
  border-radius: 12px;
  background: linear-gradient(120deg, #faf5ff 0%, #ffffff 55%, #eef6ff 100%);
  box-shadow: 0 8px 22px -20px rgba(114, 46, 209, 0.6);
}
.ud-page-title {
  font-size: 18px;
  font-weight: 600;
  color: #262626;
}
.ud-page-sub {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 2px;
}
.ud-more {
  float: right;
  font-size: 12px;
  font-weight: 400;
}
.ud-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.ud-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ud-actions {
  display: flex;
  gap: 8px;
}
.ud-scope {
  font-size: 12px;
  color: #8c8c8c;
  background: #fafafa;
  border: 1px dashed #e8e8e8;
  border-radius: 4px;
  padding: 6px 10px;
  margin-bottom: 12px;
}
/* ===== 入场动效 ===== */
@keyframes ud-fade-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes ud-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.ud-cards {
  margin-bottom: 4px;
}
.ud-cards .ant-col {
  margin-bottom: 12px;
}

/* KPI 卡：渐变底色 + 顶部色条 + 右上光球 + 悬浮抬升 */
.ud-card {
  position: relative;
  overflow: hidden;
  height: 100%;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid rgba(114, 46, 209, 0.1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 10px 24px -18px rgba(114, 46, 209, 0.55);
  transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.3, 1), box-shadow 0.28s ease,
    border-color 0.28s ease;
  animation: ud-fade-up 0.5s cubic-bezier(0.2, 0.8, 0.3, 1) both;
  will-change: transform;
}
.ud-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 3px;
  background: linear-gradient(90deg, var(--ud-accent, #722ed1), rgba(255, 255, 255, 0));
  opacity: 0.9;
}
.ud-card::after {
  content: '';
  position: absolute;
  right: -26px;
  top: -34px;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--ud-glow, rgba(114, 46, 209, 0.18)), transparent 70%);
  pointer-events: none;
  transition: transform 0.35s ease;
}
.ud-card:hover {
  transform: translateY(-4px);
  border-color: rgba(114, 46, 209, 0.28);
  box-shadow: 0 6px 12px rgba(15, 23, 42, 0.06), 0 18px 32px -16px rgba(114, 46, 209, 0.45);
}
.ud-card:hover::after {
  transform: scale(1.18);
}

/* 六张卡各自主色与浅色渐变 */
.ud-card--total {
  --ud-accent: #722ed1;
  --ud-glow: rgba(114, 46, 209, 0.2);
  background: linear-gradient(135deg, #f7f2ff 0%, #ffffff 62%);
}
.ud-card--rate {
  --ud-accent: #22c55e;
  --ud-glow: rgba(34, 197, 94, 0.18);
  background: linear-gradient(135deg, #eefaf1 0%, #ffffff 62%);
}
.ud-card--p50 {
  --ud-accent: #2f54eb;
  --ud-glow: rgba(47, 84, 235, 0.18);
  background: linear-gradient(135deg, #eef3ff 0%, #ffffff 62%);
}
.ud-card--p95 {
  --ud-accent: #fa8c16;
  --ud-glow: rgba(250, 140, 22, 0.2);
  background: linear-gradient(135deg, #fff6e8 0%, #ffffff 62%);
}
.ud-card--users {
  --ud-accent: #13c2c2;
  --ud-glow: rgba(19, 194, 194, 0.18);
  background: linear-gradient(135deg, #e9fbfb 0%, #ffffff 62%);
}
.ud-card--avg {
  --ud-accent: #eb2f96;
  --ud-glow: rgba(235, 47, 150, 0.16);
  background: linear-gradient(135deg, #fdf0f8 0%, #ffffff 62%);
}

.ud-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ud-card-label {
  font-size: 12px;
  color: #6b7280;
  letter-spacing: 0.2px;
}
.ud-card-icon {
  font-size: 16px;
  color: #c4c4c4;
  transition: transform 0.28s ease, color 0.28s ease;
}
.ud-card:hover .ud-card-icon {
  color: var(--ud-accent, #722ed1);
  transform: translateY(-2px) rotate(-6deg);
}
.ud-card-value {
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
  line-height: 1.25;
  margin-top: 2px;
}
.ud-card-unit {
  font-size: 12px;
  font-weight: 400;
  color: #8c8c8c;
  margin-left: 2px;
}
.ud-card-hint {
  font-size: 12px;
  color: #9ca3af;
}

/* 区块 = 白色卡片，带轻微投影，悬浮时描边与阴影加深 */
.ud-section {
  margin-top: 14px;
  padding: 14px 16px;
  background: #ffffff;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03), 0 8px 20px -18px rgba(15, 23, 42, 0.5);
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
  animation: ud-fade-up 0.5s 0.08s both;
}
.ud-section:hover {
  border-color: #e9dcff;
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.05), 0 16px 30px -20px rgba(114, 46, 209, 0.45);
}
.ud-section-title {
  position: relative;
  font-size: 13px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 10px;
  padding-left: 10px;
}
.ud-section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 3px;
  bottom: 3px;
  width: 3px;
  border-radius: 2px;
  background: linear-gradient(180deg, #a78bfa, #5b21b6);
}

/* 尊重系统「减少动效」偏好 */
@media (prefers-reduced-motion: reduce) {
  .ud-card,
  .ud-section,
  .ud-standalone {
    animation: none;
    transition: none;
  }
}
.ud-title-tip {
  font-size: 12px;
  font-weight: 400;
  color: #bfbfbf;
  margin-left: 8px;
}
.ud-chart {
  width: 100%;
  height: 260px;
}
.ud-heat {
  height: 240px;
}
.ud-clickable {
  cursor: pointer;
  border-radius: 4px;
  padding: 2px 4px;
  transition: background 0.2s;
}
.ud-clickable:hover {
  background: #f9f5ff;
}
.ud-drill {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #531dab;
  background: #f9f0ff;
  border: 1px solid #efdbff;
  border-radius: 4px;
  padding: 4px 10px;
  margin-bottom: 10px;
}
.ud-empty {
  color: #bfbfbf;
  font-size: 12px;
  padding: 10px 0 4px;
}
.ud-fail-row {
  margin-bottom: 10px;
}
.ud-fail-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #262626;
}
.ud-fail-num {
  color: #722ed1;
  font-weight: 600;
  margin-left: 8px;
}
.ud-rank {
  margin-bottom: 10px;
}
.ud-rank-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #262626;
}
.ud-rank-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ud-rank-num {
  color: #722ed1;
  font-weight: 600;
  flex-shrink: 0;
  margin-left: 8px;
}
.ud-rank-bar {
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  margin: 4px 0 3px;
  overflow: hidden;
}
.ud-rank-fill {
  height: 100%;
  background: #722ed1;
  border-radius: 3px;
  transition: width 0.3s;
}
.ud-rank-fill-blue {
  background: #2f54eb;
}
.ud-rank-fill-red {
  background: #ff4d4f;
}
.ud-rank-fill-orange {
  background: #faad14;
}
.ud-rank-sub {
  font-size: 12px;
  color: #bfbfbf;
}
.ud-channels {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.ud-channel {
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.ud-channel-name {
  color: #262626;
}
.ud-channel-num {
  color: #722ed1;
  font-weight: 600;
}
.ud-channel-fail {
  color: #bfbfbf;
  font-size: 12px;
}
.ud-score-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}
.ud-score-num {
  font-weight: 600;
  font-size: 13px;
  min-width: 22px;
}
.ud-score-bar {
  flex: 1;
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}
.ud-score-fill {
  display: block;
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s;
}
.ud-sample {
  font-size: 11px;
  color: #bfbfbf;
  margin-left: 4px;
}
.ud-err {
  color: #cf1322;
  /* 两行截断：错误信息再长也不会把表格撑成一条竖线 */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
  line-height: 1.5;
}
.ud-funnel-row {
  margin-bottom: 10px;
}
.ud-retention {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
}
.ud-ret-item {
  flex: 1;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  padding: 8px 10px;
  text-align: center;
}
.ud-ret-num {
  font-size: 20px;
  font-weight: 600;
  color: #722ed1;
  line-height: 1.2;
}
.ud-ret-label {
  font-size: 12px;
  color: #8c8c8c;
}
.ud-note {
  font-size: 11px;
  color: #bfbfbf;
  margin-top: 6px;
  line-height: 1.5;
}
.ud-alert {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-bottom: 8px;
  font-size: 13px;
}
.ud-alert-text {
  color: #595959;
  line-height: 1.5;
}
.ud-weekly {
  max-height: 420px;
  overflow-y: auto;
}
.ud-weekly-line {
  font-size: 13px;
  color: #262626;
  line-height: 1.9;
}
.ud-weekly-foot {
  margin-top: 12px;
  text-align: right;
}
</style>
