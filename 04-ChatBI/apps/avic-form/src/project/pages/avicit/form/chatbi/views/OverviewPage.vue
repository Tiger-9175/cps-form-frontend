<template>
  <div class="overview-page">
    <a-alert
      v-if="opsWarnings.length"
      type="warning"
      show-icon
      message="运营预警"
      :description="opsWarnings.join('；')"
      style="margin-bottom: 12px"
    />
    <div v-if="opsAlerts.length" class="ops-alert-list">
      <div v-for="a in opsAlerts" :key="a.code" class="ops-alert-item">
        <span class="ops-alert-msg">{{ a.message }}</span>
        <a class="op-link" @click="ackAlert(a)">确认</a>
        <a class="op-link" @click="silenceAlert(a)">静默 1 小时</a>
      </div>
    </div>
    <!-- 统计卡 -->
    <div class="stat-grid">
      <div class="ov-card ov-indigo">
        <div class="ov-ico">◈</div>
        <div class="ov-body">
          <div class="ov-num">{{ usage.todayCount }}</div>
          <div class="ov-label">今日提问</div>
        </div>
        <div class="ov-spark" :title="'今日成功 ' + usage.todaySuccess + ' 次'">
          {{ usage.todaySuccess }}/{{ usage.todayCount }} 成功
        </div>
      </div>
      <div class="ov-card ov-teal">
        <div class="ov-ico">✓</div>
        <div class="ov-body">
          <div class="ov-num">{{ usage.successRate }}<small>%</small></div>
          <div class="ov-label">今日成功率</div>
        </div>
        <div class="ov-spark">问答质量</div>
      </div>
      <div class="ov-card ov-amber">
        <div class="ov-ico">⚡</div>
        <div class="ov-body">
          <div class="ov-num">{{ avgSec }}<small>s</small></div>
          <div class="ov-label">平均耗时</div>
        </div>
        <div class="ov-spark">今日均值</div>
      </div>
      <div class="ov-card ov-violet">
        <div class="ov-ico">▦</div>
        <div class="ov-body">
          <div class="ov-num">{{ boards.itemCount }}</div>
          <div class="ov-label">看板图表</div>
        </div>
        <div class="ov-spark">{{ boards.count }} 个看板</div>
      </div>
      <div class="ov-card ov-amber">
        <div class="ov-ico">⏱</div>
        <div class="ov-body">
          <div class="ov-num">{{ p95Sec }}<small>s</small></div>
          <div class="ov-label">P95 耗时</div>
        </div>
        <div class="ov-spark">今日</div>
      </div>
      <div class="ov-card ov-rose">
        <div class="ov-ico">!</div>
        <div class="ov-body">
          <div class="ov-num">{{ badOpen }}</div>
          <div class="ov-label">Bad Case 待处理</div>
        </div>
        <div class="ov-spark">问题入口</div>
      </div>
      <div class="ov-card ov-teal">
        <div class="ov-ico">✦</div>
        <div class="ov-body">
          <div class="ov-num">{{ quality.goldenActive || 0 }}</div>
          <div class="ov-label">已激活金句</div>
        </div>
        <div class="ov-spark">回归资产</div>
      </div>
      <div class="ov-card ov-rose">
        <div class="ov-ico">⌁</div>
        <div class="ov-body">
          <div class="ov-num">{{ routing.noMatchRate || 0 }}<small>%</small></div>
          <div class="ov-label">路由未命中率</div>
        </div>
        <div class="ov-spark">近 1 日</div>
      </div>
      <div class="ov-card ov-teal">
        <div class="ov-ico">✓</div>
        <div class="ov-body">
          <div class="ov-num">{{ golden.passRate || 0 }}<small>%</small></div>
          <div class="ov-label">金句通过率</div>
        </div>
        <div class="ov-spark">{{ golden.passed || 0 }}/{{ golden.activeTotal || 0 }}</div>
      </div>
      <div class="ov-card ov-violet">
        <div class="ov-ico">¤</div>
        <div class="ov-body">
          <div class="ov-num">{{ llm.cost || 0 }}</div>
          <div class="ov-label">LLM 成本</div>
        </div>
        <div class="ov-spark">{{ llm.calls || 0 }} 次调用</div>
      </div>
    </div>

    <div class="ov-two-col">
      <!-- 趋势图 -->
      <div class="panel trend-panel">
        <div class="panel-head">
          <span class="panel-title">近 7 日问答趋势</span>
          <span class="panel-sub">提问量 / 成功量</span>
        </div>
        <div ref="trendChart" class="trend-chart" v-show="trend.length"></div>
        <div v-if="!trend.length" class="chart-empty">暂无问答记录</div>
      </div>

      <!-- 治理待办 -->
      <div class="panel todo-panel">
        <div class="panel-head">
          <span class="panel-title">治理待办</span>
          <span class="panel-sub">语义资产健康度</span>
        </div>
        <div class="todo-list">
          <div class="todo-item" @click="$emit('navigate', 'metrics')">
            <span class="todo-ico ico-violet">Σ</span>
            <div class="todo-main">
              <div class="todo-name">指标字典</div>
              <div class="todo-desc">{{ governance.apiCount || 0 }} 个 API 已登记</div>
            </div>
            <div class="todo-val">
              <b class="v-ok">{{ governance.metricCount }}</b>
              <span>个指标</span>
            </div>
            <span class="todo-arrow">→</span>
          </div>
          <div class="todo-item" @click="$emit('navigate', 'suggestions')">
            <span class="todo-ico ico-amber">✎</span>
            <div class="todo-main">
              <div class="todo-name">预设问法</div>
              <div class="todo-desc">用户端欢迎页快捷提问</div>
            </div>
            <div class="todo-val">
              <b class="v-ok">{{ governance.suggestionCount || 0 }}</b>
              <span>条</span>
            </div>
            <span class="todo-arrow">→</span>
          </div>
          <div class="todo-item" @click="$emit('navigate', 'audit')">
            <span class="todo-ico ico-teal">▤</span>
            <div class="todo-main">
              <div class="todo-name">失败回放</div>
              <div class="todo-desc">今日 {{ usage.todayCount - usage.todaySuccess }} 次失败</div>
            </div>
            <div class="todo-val">
              <b :class="usage.todayCount - usage.todaySuccess ? 'v-warn' : 'v-ok'">{{ usage.todayCount - usage.todaySuccess }}</b>
              <span>次待排查</span>
            </div>
            <span class="todo-arrow">→</span>
          </div>
          <div class="todo-item" @click="$emit('navigate', 'badcases')">
            <span class="todo-ico ico-amber">!</span>
            <div class="todo-main">
              <div class="todo-name">Bad Case</div>
              <div class="todo-desc">待处理 {{ badOpen }} 条，归因/分派/转金句</div>
            </div>
            <div class="todo-val">
              <b :class="badOpen ? 'v-warn' : 'v-ok'">{{ badOpen }}</b>
              <span>条待处理</span>
            </div>
            <span class="todo-arrow">→</span>
          </div>
          <div class="todo-item" @click="$emit('navigate', 'goldencases')">
            <span class="todo-ico ico-violet">✦</span>
            <div class="todo-main">
              <div class="todo-name">金句回归集</div>
              <div class="todo-desc">已激活 {{ quality.goldenActive || 0 }} 条，发版前跑批</div>
            </div>
            <div class="todo-val">
              <b class="v-ok">{{ quality.goldenActive || 0 }}</b>
              <span>条</span>
            </div>
            <span class="todo-arrow">→</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { fetchOverview, ackOpsAlert, silenceOpsAlert } from '../data/chatbiAdminService'

export default {
  name: 'AdminOverviewPage',
  data() {
    return {
      usage: { todayCount: 0, todaySuccess: 0, successRate: 0, avgDurationMs: 0, trend: [] },
      governance: { metricCount: 0, apiCount: 0, suggestionCount: 0, relationCount: 0 },
      quality: { total: 0, open: 0, processing: 0, resolved: 0, golden: 0, goldenActive: 0 },
      routing: { total: 0, noMatchRate: 0, directRate: 0 },
      golden: { activeTotal: 0, passed: 0, failed: 0, passRate: 0 },
      llm: { calls: 0, cost: 0 },
      opsWarnings: [],
      opsAlerts: [],
      boards: { count: 0, itemCount: 0 },
      chart: null,
      resizeHandler: null
    }
  },
  computed: {
    trend() {
      return this.usage.trend || []
    },
    avgSec() {
      const ms = this.usage.avgDurationMs || 0
      return ms >= 10000 ? (ms / 1000).toFixed(0) : (ms / 1000).toFixed(1)
    },
    p95Sec() {
      const ms = this.usage.p95DurationMs || 0
      return ms >= 10000 ? (ms / 1000).toFixed(0) : (ms / 1000).toFixed(1)
    },
    badOpen() {
      return (this.quality.open || 0) + (this.quality.processing || 0)
    }
  },
  mounted() {
    this.load()
    this.resizeHandler = () => this.chart && this.chart.resize()
    window.addEventListener('resize', this.resizeHandler)
  },
  beforeDestroy() {
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler)
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    async load() {
      try {
        const data = await fetchOverview()
        this.usage = data.usage || this.usage
        this.governance = data.governance || this.governance
        this.quality = data.quality || this.quality
        this.routing = data.routing || this.routing
        this.golden = data.golden || this.golden
        this.llm = data.llm || this.llm
        this.opsWarnings = data.opsWarnings || []
        this.opsAlerts = data.opsAlerts || []
        this.boards = data.boards || this.boards
        this.$nextTick(this.renderTrend)
      } catch (e) {
        this.$message.error('概览加载失败: ' + e.message)
      }
    },
    async ackAlert(alert) {
      try {
        await ackOpsAlert(alert.code)
        this.$message.success('已确认')
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async silenceAlert(alert) {
      try {
        await silenceOpsAlert(alert.code, 60)
        this.$message.success('已静默 1 小时')
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    renderTrend() {
      if (!this.$refs.trendChart || !this.trend.length) return
      if (!this.chart) {
        this.chart = echarts.init(this.$refs.trendChart)
      }
      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['提问量', '成功量'], top: 0, right: 0, textStyle: { fontSize: 11.5, color: '#6b7080' } },
        grid: { left: 40, right: 14, top: 34, bottom: 26 },
        xAxis: {
          type: 'category',
          data: this.trend.map(t => t.day),
          axisLabel: { fontSize: 11, color: '#8b8fa3' },
          axisLine: { lineStyle: { color: '#e4e6ef' } },
          axisTick: { show: false }
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          axisLabel: { fontSize: 11, color: '#8b8fa3' },
          splitLine: { lineStyle: { color: '#eef0f6' } }
        },
        series: [
          {
            name: '提问量',
            type: 'bar',
            barMaxWidth: 18,
            itemStyle: { color: '#a5b4fc', borderRadius: [4, 4, 0, 0] },
            data: this.trend.map(t => t.total)
          },
          {
            name: '成功量',
            type: 'line',
            smooth: true,
            symbolSize: 6,
            itemStyle: { color: '#4f46e5' },
            lineStyle: { width: 2.5, color: '#4f46e5' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(79,70,229,0.16)' },
                { offset: 1, color: 'rgba(79,70,229,0)' }
              ])
            },
            data: this.trend.map(t => t.success)
          }
        ]
      }, true)
    }
  }
}
</script>

<style scoped>
.overview-page {
  max-width: 1280px;
}

/* ===== 统计卡 ===== */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 18px;
}

.ov-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e9ebf3;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
  overflow: hidden;
}

.ov-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 14px 34px rgba(16, 24, 40, 0.08);
}

.ov-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
}

.ov-indigo::before { background: linear-gradient(90deg, #4f46e5, #818cf8); }
.ov-teal::before { background: linear-gradient(90deg, #0d9488, #2dd4bf); }
.ov-amber::before { background: linear-gradient(90deg, #d97706, #fbbf24); }
.ov-violet::before { background: linear-gradient(90deg, #7c3aed, #c084fc); }
.ov-rose::before { background: linear-gradient(90deg, #e11d48, #fb7185); }

.ov-ico {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 13px;
  font-size: 19px;
  flex-shrink: 0;
}

.ov-indigo .ov-ico { color: #4f46e5; background: rgba(79, 70, 229, 0.09); }
.ov-teal .ov-ico { color: #0d9488; background: rgba(13, 148, 136, 0.09); }
.ov-amber .ov-ico { color: #d97706; background: rgba(217, 119, 6, 0.1); }
.ov-violet .ov-ico { color: #7c3aed; background: rgba(124, 58, 237, 0.09); }
.ov-rose .ov-ico { color: #e11d48; background: rgba(225, 29, 72, 0.09); }

.ov-body { min-width: 0; }

.ov-num {
  font-size: 26px;
  font-weight: 800;
  color: #1f2337;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.ov-num small {
  font-size: 14px;
  font-weight: 700;
  color: #6b7080;
  margin-left: 1px;
}

.ov-label {
  font-size: 12.5px;
  color: #8b8fa3;
  margin-top: 2px;
}

.ov-spark {
  position: absolute;
  right: 14px;
  bottom: 12px;
  font-size: 10.5px;
  color: #b1b5c6;
}

/* ===== 双列 ===== */
.ov-two-col {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 16px;
}

.panel {
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e9ebf3;
  padding: 18px;
}

.panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
}

.panel-title {
  font-size: 15px;
  font-weight: 700;
  color: #1f2337;
}

.panel-sub {
  font-size: 12px;
  color: #9aa0b4;
}

.trend-chart {
  height: 300px;
}

.chart-empty {
  height: 300px;
  display: grid;
  place-items: center;
  color: #b1b5c6;
  font-size: 13px;
}

/* ===== 治理待办 ===== */
.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #edeef5;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #fdfdff;
}

.todo-item:hover {
  border-color: rgba(79, 70, 229, 0.35);
  box-shadow: 0 6px 18px rgba(79, 70, 229, 0.08);
  transform: translateX(2px);
}

.todo-ico {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 14px;
  flex-shrink: 0;
}

.ico-violet { color: #7c3aed; background: rgba(124, 58, 237, 0.09); }
.ico-teal { color: #0d9488; background: rgba(13, 148, 136, 0.09); }

.todo-main {
  flex: 1;
  min-width: 0;
}

.todo-name {
  font-size: 13.5px;
  font-weight: 700;
  color: #2a2f47;
}

.todo-desc {
  font-size: 12px;
  color: #9aa0b4;
  margin-top: 1px;
}

.todo-val {
  text-align: right;
}

.todo-val b {
  display: block;
  font-size: 18px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.todo-val span {
  font-size: 11px;
  color: #9aa0b4;
}

.v-warn { color: #d97706; }
.v-ok { color: #4f46e5; }

.todo-arrow {
  color: #c2c6d6;
  font-size: 15px;
  transition: all 0.2s;
}

.todo-item:hover .todo-arrow {
  color: #4f46e5;
}

.ops-alert-list {
  margin: -4px 0 12px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  padding: 8px 12px;
}

.ops-alert-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0;
  font-size: 12px;
  color: #9a3412;
}

.ops-alert-msg { flex: 1; }

.ops-alert-item .op-link {
  color: #4f46e5;
  white-space: nowrap;
}
</style>
