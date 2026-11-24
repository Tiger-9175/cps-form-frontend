<template>
  <div class="assistant-message">
    <!-- 执行步骤 -->
    <div v-if="msg.steps.length" class="steps">
      <div
        v-for="(s, i) in msg.steps"
        :key="i"
        class="step-item"
        :class="{ 'step-warn': s.stage === 'retry' }"
      >
        <span class="step-dot" :class="s.stage">{{ stepIcon(s.stage) }}</span>
        <span class="step-text">{{ s.message }}</span>
      </div>
      <div v-if="msg.status === 'pending'" class="step-item">
        <a-spin size="small" />
      </div>
    </div>

    <!-- 分析思路 + SQL -->
    <div v-if="msg.thought" class="thought">
      <span class="thought-label">分析思路</span>{{ msg.thought }}
    </div>
    <div v-if="msg.sql" class="sql-block">
      <div class="sql-head">
        <span>生成的 SQL</span>
        <a class="copy-link" @click="copySql">复制</a>
      </div>
      <pre class="sql-code">{{ msg.sql }}</pre>
    </div>

    <!-- 错误/提示：未命中但有候选时降级为提示，不做错误告警 -->
    <a-alert
      v-if="msg.status === 'failed'"
      :type="candidates.length ? 'info' : 'error'"
      show-icon
      :message="msg.error || '查询失败'"
      class="error-alert"
    />

    <!-- 结果 -->
    <template v-if="msg.result && msg.result.success">
      <!-- 指标卡片 -->
      <div v-if="displayType === 'number'" class="number-card">
        <div class="number-label">{{ result.title }}</div>
        <div class="number-value">{{ numberPrefix }}{{ numberValue }}</div>
        <div v-if="compareInfo" class="number-compare">
          <span :class="compareInfo.up ? 'trend-up' : 'trend-down'">
            {{ compareInfo.up ? '↑' : '↓' }} {{ compareInfo.pct }}
          </span>
          <span class="compare-label">{{ compareInfo.label }} {{ numberPrefix }}{{ compareInfo.prev }}</span>
        </div>
        <div class="number-sub">{{ numberLabel }}</div>
      </div>

      <!-- 图表 + 类型切换 -->
      <div v-else-if="['bar', 'line', 'pie', 'heatmap'].includes(displayType)" class="chart-card">
        <div class="chart-head">
          <div class="chart-title">{{ result.title }}</div>
          <a-radio-group v-if="switchable" v-model="msg.displayType" size="small" button-style="solid" class="chart-switch">
            <a-radio-button value="bar">柱状</a-radio-button>
            <a-radio-button value="line">折线</a-radio-button>
            <a-radio-button value="pie">饼图</a-radio-button>
            <a-radio-button v-if="canHeatmap" value="heatmap">热力图</a-radio-button>
            <a-radio-button value="table">表格</a-radio-button>
          </a-radio-group>
        </div>
        <ChartView
          ref="chartView"
          :type="displayType"
          :columns="result.columns"
          :rows="result.rows"
          :drillable="!!drillTarget"
          @item-click="onDrill"
        />
      </div>

      <!-- 表格 -->
      <div v-else class="table-card">
        <div class="chart-head">
          <div class="chart-title">{{ result.title }}</div>
          <a-radio-group v-if="switchable" v-model="msg.displayType" size="small" button-style="solid" class="chart-switch">
            <a-radio-button value="bar">柱状</a-radio-button>
            <a-radio-button value="line">折线</a-radio-button>
            <a-radio-button value="pie">饼图</a-radio-button>
            <a-radio-button v-if="canHeatmap" value="heatmap">热力图</a-radio-button>
            <a-radio-button value="table">表格</a-radio-button>
          </a-radio-group>
        </div>
        <a-table
          size="small"
          :columns="tableColumns"
          :data-source="tableData"
          :pagination="tableData.length > 10 ? { pageSize: 10 } : false"
          :scroll="{ y: 320 }"
          rowKey="__idx"
        />
      </div>

      <div v-if="!result.rows.length" class="no-data">查询无结果</div>
    </template>

    <!-- 相似指标候选：未精确命中指标字典时的降级点选(不阻断正常查询链路) -->
    <div v-if="candidates.length" class="cand-block">
      <div class="cand-head">
        <span class="cand-title">你是不是想问这些指标？</span>
        <span class="cand-hint">点击直接查询</span>
      </div>
      <div class="cand-list">
        <button
          v-for="c in candidates"
          :key="c.metricName"
          class="cand-chip"
          :disabled="asking"
          :title="c.matchedTerm ? '匹配「' + c.matchedTerm + '」' : ''"
          @click="pickCandidate(c)"
        >
          <span class="cand-name">{{ c.metricName }}</span>
          <span class="cand-src" :class="c.source === 'API' ? 'src-api' : 'src-sql'">
            {{ c.source === 'API' ? '指标平台' : '数仓口径' }}
          </span>
          <span v-if="c.domain" class="cand-domain">{{ c.domain }}</span>
          <span class="cand-score">{{ Math.round(c.score * 100) }}%</span>
        </button>
      </div>
    </div>

    <!-- 阈值告警 -->
    <div v-if="alertMessages.length" class="alert-banner">
      <a-icon type="alert" class="alert-ico" />
      <div class="alert-body">
        <div v-for="(a, i) in alertMessages" :key="i">{{ a }}</div>
      </div>
    </div>

    <!-- 结果可信度：来源 / 取数时间 / 口径负责人 / 分析计划 -->
    <div v-if="msg.result && msg.result.success" class="trust-strip">
      <span class="trust-item"><a-icon type="api" />{{ sourceLabel }}</span>
      <span v-if="msg.result.dataAsOf" class="trust-item">取数 {{ msg.result.dataAsOf }}</span>
      <span v-if="msg.result.dataOwner" class="trust-item">口径 {{ msg.result.dataOwner }}</span>
      <span v-if="msg.result.dataFreshness" class="trust-item">时效 {{ msg.result.dataFreshness }}</span>
      <span v-if="msg.result.sourceTable" class="trust-item">源表 {{ msg.result.sourceTable }}</span>
      <span v-if="msg.result.llmConfidence != null" class="trust-item">
        置信度 {{ Math.round(msg.result.llmConfidence * 100) }}%
      </span>
      <a-tooltip v-if="msg.result.planNote" :title="msg.result.planNote">
        <span class="trust-item plan"><a-icon type="branches" />分析计划</span>
      </a-tooltip>
      <span v-if="msg.result.analysisScope" class="trust-item scope">{{ msg.result.analysisScope }}</span>
      <span v-if="trust && trust.metricVersion" class="trust-item">版本 v{{ trust.metricVersion }}</span>
      <span v-if="trust && trust.qualityStatus" class="trust-item"
            :class="{ warn: trust.qualityStatus !== 'PASS' }">
        质量 {{ trust.qualityStatus }}
      </span>
      <span v-if="trust && trust.contractStatus" class="trust-item"
            :class="{ warn: trust.contractStatus === 'INVALID' }">
        契约 {{ trust.contractStatus }}
      </span>
      <a-popover v-if="trust" placement="topLeft" trigger="click">
        <template slot="title">可信信息</template>
        <template slot="content">
          <div class="trust-pop">
            <div class="trust-explain">{{ trust.explain }}</div>
            <div class="trust-row"><span>来源</span><b>{{ trust.sourceLabel }}</b></div>
            <div class="trust-row"><span>Owner</span><b>{{ trust.owner || '未配置' }}</b></div>
            <div class="trust-row"><span>时效</span><b>{{ trust.freshness || '未声明' }}</b></div>
            <div class="trust-row"><span>取数时间</span><b>{{ trust.dataAsOf || '-' }}</b></div>
            <div class="trust-row"><span>版本</span><b>{{ trust.metricVersion ? 'v' + trust.metricVersion : '无已审批版本' }}</b></div>
            <div class="trust-row"><span>质量</span><b>{{ trust.qualityStatus || '未检查' }}</b></div>
            <div v-if="trust.warnings && trust.warnings.length" class="trust-warn">
              <div v-for="(w, i) in trust.warnings" :key="i">· {{ w }}</div>
            </div>
          </div>
        </template>
        <span class="trust-item trust-detail"><a-icon type="safety-certificate" />可信信息</span>
      </a-popover>
      <span v-if="msg.result.fromCache" class="trust-item cache">
        {{ msg.result.cacheNote || '缓存' }}
      </span>
      <a-tooltip v-if="msg.result.anomalyNote" :title="msg.result.anomalyNote">
        <span class="trust-item warn"><a-icon type="warning" />异常提示</span>
      </a-tooltip>
    </div>
    <details v-if="msg.result && msg.result.planJson" class="plan-json">
      <summary>查看分析计划</summary>
      <pre>{{ prettyPlan }}</pre>
    </details>

    <!-- 大模型结论摘要（按需生成） -->
    <div v-if="msg.summary" class="summary-block">
      <div class="summary-head"><a-icon type="bulb" /> 结论</div>
      <div class="summary-text">{{ msg.summary }}</div>
    </div>

    <!-- 页脚信息 + 反馈/导出 -->
    <div v-if="msg.status !== 'pending'" class="meta">
      <span>{{ resultMode }}</span>
      <span v-if="msg.result && msg.result.success">{{ msg.result.rowCount }} 行数据</span>
      <span v-if="msg.result && msg.result.attempts > 1">重试 {{ msg.result.attempts }} 次</span>
      <a-tooltip v-if="canCollect" title="收藏到我的看板，长期跟踪">
        <a class="collect-btn" :class="{ collected }" @click="collect">
          <span class="star">★</span>{{ collected ? '已收藏' : '收藏到看板' }}
        </a>
      </a-tooltip>
      <span class="meta-spacer"></span>
      <a v-if="msg.result" class="op-link" @click="copyAnswer">复制</a>
      <a v-if="canExportCsv" class="op-link" @click="exportCsv">导出 CSV</a>
      <a v-if="canShare" class="op-link" @click="share">{{ sharing ? '生成中…' : '分享' }}</a>
      <a v-if="canSubscribe" class="op-link" @click="subscribe">{{ subscribing ? '订阅中…' : '订阅' }}</a>
      <a v-if="['bar', 'line', 'pie', 'heatmap'].includes(displayType)" class="op-link" @click="exportChart">导出图片</a>
      <a v-if="msg.result && msg.result.success" class="op-link" @click="summarize">
        {{ summarizing ? '生成中…' : '生成结论' }}
      </a>
      <a v-if="canRequery" class="op-link" @click="regenerate">重新生成</a>
      <span v-if="msg.result" class="feedback">
        <a-tooltip title="有用">
          <a-icon type="like" :class="{ active: msg.feedbackRating === 'up' }" @click="onFeedback('up')" />
        </a-tooltip>
        <a-tooltip title="不对">
          <a-icon type="dislike" :class="{ active: msg.feedbackRating === 'down' }" @click="onFeedback('down')" />
        </a-tooltip>
      </span>
    </div>
  </div>
</template>

<script>
import { useChatStore } from '../store/chat'
import { addBoardItem } from '../data/chatbiBoardService'
import { summarizeMessage } from '../data/chatbiChatService'
import { createShare } from '../data/chatbiConversationService'
import { createSubscription } from '../data/chatbiSubscriptionService'
import ChartView, { formatCompact } from './ChartView.vue'

/** 图表下钻：维度 → 下一级细分维度(生产数据无层级维度,保留通用地理层级) */
export default {
  name: 'AssistantMessage',
  components: { ChartView },
  props: {
    msg: { type: Object, required: true }
  },
  data() {
    return {
      collected: false,
      collecting: false,
      summarizing: false,
      sharing: false,
      subscribing: false
    }
  },
  computed: {
    result() {
      return this.msg.result || {}
    },
    /** 未精确命中指标字典时的相似候选(后端按相似度 top-k 返回) */
    candidates() {
      return (this.msg.result && this.msg.result.candidates) || []
    },
    /** 成功且有数据的结果才可收藏到看板 */
    canCollect() {
      return this.result.success && (this.result.rows || []).length > 0
    },
    displayType() {
      return this.msg.displayType || this.result.chartType
    },
    /** 数据可切换图表形态：多行多列才提供切换 */
    switchable() {
      const rows = this.result.rows || []
      const cols = this.result.columns || []
      return rows.length >= 2 && cols.length >= 2
    },
    canHeatmap() {
      const rows = this.result.rows || []
      const cols = this.result.columns || []
      return rows.length >= 2 && cols.length >= 3
    },
    numberValue() {
      if (!this.result.rows.length || !this.result.rows[0].length) return '-'
      const v = this.result.rows[0][this.result.rows[0].length - 1]
      return typeof v === 'number' ? formatCompact(v) : v
    },
    /** 金额类指标加货币符号 */
    numberPrefix() {
      return /额|GMV|金额|利润|成本|价格/.test(this.numberLabel || '') ? '¥' : ''
    },
    /** 单值卡片标签：结果行含维度列时(如最值分析"4车间 | 85")拼接"维度值 · 指标名" */
    numberLabel() {
      const cols = this.result.columns || []
      const rows = this.result.rows || []
      if (cols.length >= 2 && rows.length && rows[0].length >= 2) {
        const dim = rows[0][0]
        if (dim != null && typeof dim !== 'number' && String(dim).trim()) {
          return `${dim} · ${cols[cols.length - 1]}`
        }
      }
      return cols[cols.length - 1] || ''
    },
    /** 同环比信息(compareLabel/changePct 由后端计算) */
    compareInfo() {
      const r = this.result
      if (!r.compareLabel || r.changePct == null || r.prevValue == null) return null
      return {
        up: r.changePct >= 0,
        pct: Math.abs(r.changePct).toFixed(1) + '%',
        label: r.compareLabel,
        prev: formatCompact(r.prevValue)
      }
    },
    /** 当前维度是否有下钻目标 */
    /** 指标登记的可切维度中，取第一个尚未出现在结果列里的维度作为下钻目标 */
    drillTarget() {
      const r = this.result
      if (!r || !r.dimensions) return null
      const cols = r.columns || []
      const dims = String(r.dimensions).split(',').map(s => s.trim()).filter(Boolean)
      for (const d of dims) {
        const name = d.indexOf(':') >= 0 ? d.split(':').pop().trim() : d
        if (name && cols.indexOf(name) < 0) return name
      }
      return null
    },
    tableColumns() {
      return (this.result.columns || []).map(c => ({
        title: c,
        dataIndex: c,
        customRender: text => {
          if (typeof text !== 'number') return text
          if (/占比|率|百分比|比例/.test(c)) return text.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + '%'
          return formatCompact(text)
        }
      }))
    },
    tableData() {
      const cols = this.result.columns || []
      return (this.result.rows || []).map((row, idx) => {
        const obj = { __idx: idx }
        cols.forEach((c, i) => {
          obj[c] = row[i]
        })
        return obj
      })
    },
    resultMode() {
      return (this.result && this.result.mode) || ''
    },
    asking() {
      return useChatStore().asking
    },
    trust() {
      return (this.result && this.result.trust) || null
    },
    sourceLabel() {
      const r = this.result || {}
      if (this.trust && this.trust.sourceLabel) return this.trust.sourceLabel
      if (r.mode === '数仓SQL') return '数仓SQL · 只读模板'
      if (r.apiEndpoint) {
        try {
          return '指标平台 · ' + new URL(r.apiEndpoint).host
        } catch (e) {
          return '指标平台 API'
        }
      }
      if (r.analysisScope) return '会话结果表'
      return '指标平台'
    },
    canExportCsv() {
      return !!(this.result && this.result.columns && this.result.rows && this.result.rows.length)
    },
    canRequery() {
      return !!(this.result && this.result.question)
    },
    canShare() {
      return !!(this.result && this.result.success
        && (this.msg.resultId || this.result.messageId))
    },
    canSubscribe() {
      return !!(this.result && this.result.success && this.result.question)
    },
    prettyPlan() {
      const raw = this.result && this.result.planJson
      if (!raw) return ''
      try {
        return JSON.stringify(JSON.parse(raw), null, 2)
      } catch (e) {
        return raw
      }
    },
    alertMessages() {
      return (this.msg.result && this.msg.result.alertMessages) || []
    }
  },
  methods: {
    stepIcon(stage) {
      const map = {
        metadata: '📊',
        thinking: '🧠',
        guard: '🛡',
        executing: '⚡',
        retry: '⚠',
        done: '✅'
      }
      return map[stage] || '•'
    },
    copySql() {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(this.msg.sql || '')
      }
    },
    /** 点选相似指标候选：优先用该指标的典型问法提问(可命中口径)，否则直接用指标名 */
    pickCandidate(cand) {
      if (this.asking) return
      useChatStore().ask(cand.sampleQuestion || cand.metricName)
    },
    /** 图表下钻：按下一级维度 + 当前维度值过滤 追问 */
    onDrill(payload) {
      const next = this.drillTarget
      if (!next || this.asking) return
      const cols = this.result.columns || []
      const dim = cols[0]
      const measure = cols[cols.length - 1]
      useChatStore().ask(`按${next}看${dim}为${payload.name}的${measure}`)
    },
    /** 回答反馈：有用/不对，按消息ID幂等保存 */
    async onFeedback(rating) {
      try {
        await useChatStore().feedback(this.msg, rating)
        this.$message.success('感谢反馈')
      } catch (e) {
        this.$message.error('反馈失败: ' + e.message)
      }
    },
    /** 复制回答（思路 + 表格文本） */
    copyAnswer() {
      const r = this.result
      if (!r) return
      const lines = []
      if (r.thought) lines.push(r.thought)
      if (r.columns && r.rows) {
        lines.push(r.columns.join('\t'))
        r.rows.slice(0, 200).forEach(row => {
          lines.push(row.map(v => (v == null ? '' : String(v))).join('\t'))
        })
      }
      const text = lines.join('\n')
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(() => this.$message.success('已复制'))
          .catch(() => this.fallbackCopy(text))
      } else {
        this.fallbackCopy(text)
      }
    },
    async subscribe() {
      if (this.subscribing) return
      const question = this.result && this.result.question
      if (!question) return
      this.subscribing = true
      try {
        await createSubscription(question, this.result.title || question, 'DAILY')
        this.$message.success('已订阅每日执行')
      } catch (e) {
        this.$message.error('订阅失败: ' + (e.message || '未知错误'))
      } finally {
        this.subscribing = false
      }
    },
    async share() {
      if (this.sharing) return
      const messageId = this.msg.resultId || (this.result && this.result.messageId)
      if (!messageId) {
        this.$message.warning('暂无可分享的消息')
        return
      }
      this.sharing = true
      try {
        const data = await createShare(messageId)
        if (!data.token) throw new Error('分享令牌为空')
        const url = new URL(window.location.href)
        url.searchParams.set('menu', 'share')
        url.searchParams.set('token', data.token)
        const link = url.toString()
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(link)
          this.$message.success('分享链接已复制，7 天内有效')
        } else {
          this.fallbackCopy(link)
        }
      } catch (e) {
        this.$message.error('分享失败: ' + (e.message || '未知错误'))
      } finally {
        this.sharing = false
      }
    },
    fallbackCopy(text) {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        this.$message.success('已复制')
      } catch (e) {
        this.$message.warning('复制失败，请手动选择文本')
      }
    },
    /** 导出当前图表为 PNG */
    exportChart() {
      const chart = this.$refs.chartView
      if (chart && chart.exportImage) {
        chart.exportImage(this.result.title || '图表')
      } else {
        this.$message.warning('当前没有可导出的图表')
      }
    },
    /** 导出当前结果为 CSV（Excel 可直接打开） */
    exportCsv() {
      const r = this.result
      if (!r || !r.columns || !r.rows) return
      const esc = v => '"' + (v == null ? '' : String(v)).replace(/"/g, '""') + '"'
      const lines = [r.columns.map(esc).join(',')]
      r.rows.forEach(row => {
        lines.push(row.map(esc).join(','))
      })
      const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = (r.title || '问数结果') + '.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    },
    /** 基于当前结果生成结论摘要（后端调用大模型，只做文本总结） */
    async summarize() {
      if (this.summarizing || !this.result) return
      const messageId = this.msg.resultId || (this.msg.result && this.msg.result.messageId)
      if (!messageId) {
        this.$message.warning('消息尚未保存，暂不能生成结论')
        return
      }
      this.summarizing = true
      try {
        const r = await summarizeMessage(messageId)
        this.$set(this.msg, 'summary', r.summary || '')
        if (!r.summary) this.$message.warning('模型未返回结论')
      } catch (e) {
        this.$message.error('生成结论失败: ' + (e.message || '未知错误'))
      } finally {
        this.summarizing = false
      }
    },
    /** 覆盖式重新生成：删除旧回答，保留原问题，重新执行 */
    async regenerate() {
      if (this.asking || !this.result) return
      try {
        await useChatStore().regenerate(this.msg)
      } catch (e) {
        this.$message.error('重新生成失败: ' + (e.message || '未知错误'))
      }
    },
    /** 收藏当前回答快照到看板(默认看板自动创建) */
    async collect() {
      if (this.collected || this.collecting) return
      this.collecting = true
      const r = this.result
      try {
        await addBoardItem({
          question: r.question || this.msg.question || '',
          sqlText: this.msg.sql || '',
          chartType: this.displayType,
          payloadJson: JSON.stringify({
            title: r.title,
            columns: r.columns,
            rows: r.rows,
            question: r.question
          })
        })
        this.collected = true
        this.$message.success('已收藏到「我的看板」')
      } catch (e) {
        this.$message.error('收藏失败: ' + e.message)
      } finally {
        this.collecting = false
      }
    }
  }
}
</script>

<style scoped>
.assistant-message {
  background: #fff;
  border: 1px solid #ececf4;
  border-radius: 12px;
  padding: 12px 14px;
  max-width: 100%;
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.04);
  transition: box-shadow 0.25s ease;
}

.assistant-message:hover {
  box-shadow: 0 8px 24px rgba(79, 70, 229, 0.07);
}

.steps {
  margin-bottom: 10px;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2.5px 0;
}

.step-dot {
  font-size: 13px;
  width: 18px;
  text-align: center;
}

.step-warn .step-text {
  color: #d97706;
}

.step-text {
  font-size: 12.5px;
  color: #475569;
}

.thought {
  font-size: 13px;
  color: #334155;
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 10px;
  line-height: 1.6;
}

.thought-label {
  color: #2563eb;
  font-weight: 600;
  margin-right: 8px;
}

.sql-block {
  margin-bottom: 12px;
}

.sql-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #64748b;
  margin-bottom: 6px;
}

.copy-link {
  color: #2563eb;
  cursor: pointer;
  font-size: 12px;
}

.error-alert {
  margin-bottom: 10px;
}

.number-card {
  background: linear-gradient(135deg, #eef2ff, #f5f3ff);
  border: 1px solid #e0e7ff;
  border-radius: 14px;
  padding: 18px;
  text-align: center;
}

.number-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 6px;
}

.number-value {
  font-size: 32px;
  font-weight: 800;
  background: linear-gradient(120deg, #4338ca, #7c3aed);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-variant-numeric: tabular-nums;
}

.number-compare {
  margin-top: 6px;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}

.trend-up {
  color: #16a34a;
  font-weight: 700;
  font-size: 15px;
}

.trend-down {
  color: #dc2626;
  font-weight: 700;
  font-size: 15px;
}

.compare-label {
  font-size: 12px;
  color: #64748b;
}

.number-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 4px;
}

.chart-card,
.table-card {
  margin-top: 4px;
}

.chart-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  gap: 10px;
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.no-data {
  text-align: center;
  color: #94a3b8;
  padding: 18px 0;
  font-size: 13px;
}

/* 相似指标候选 */
.cand-block {
  margin-top: 12px;
  background: linear-gradient(120deg, #f6f5ff, #f2f7ff);
  border: 1px dashed #d8d5fb;
  border-radius: 12px;
  padding: 10px 12px;
}

.cand-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
}

.cand-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #4c1d95;
}

.cand-hint {
  font-size: 11px;
  color: #9aa0b4;
}

.cand-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cand-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #fff;
  border: 1px solid #e2e0fb;
  border-radius: 999px;
  padding: 5px 10px 5px 12px;
  font-size: 12.5px;
  color: #312e81;
  cursor: pointer;
  transition: all 0.18s ease;
}

.cand-chip:hover:not(:disabled) {
  border-color: #8b5cf6;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.14);
  transform: translateY(-1px);
}

.cand-chip:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.cand-name {
  font-weight: 700;
}

.cand-src {
  font-size: 10.5px;
  border-radius: 999px;
  padding: 1px 6px;
}

.cand-src.src-api {
  color: #7c3aed;
  background: rgba(124, 58, 237, 0.1);
}

.cand-src.src-sql {
  color: #2563eb;
  background: rgba(37, 99, 235, 0.1);
}

.cand-domain {
  font-size: 10.5px;
  color: #64748b;
}

.cand-score {
  font-size: 10.5px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11.5px;
  color: #94a3b8;
  margin-top: 10px;
  border-top: 1px dashed #eef2f6;
  padding-top: 8px;
  align-items: center;
}

.trust-detail {
  cursor: pointer;
  color: #4f46e5;
}

.trust-pop {
  max-width: 320px;
  font-size: 12px;
}

.trust-explain {
  margin-bottom: 8px;
  color: #1f2340;
  line-height: 1.6;
}

.trust-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 3px 0;
}

.trust-row span { color: #8b8fa3; }
.trust-row b { color: #1f2340; font-weight: 500; text-align: right; }

.trust-warn {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  color: #9a3412;
  background: #fff7ed;
}

.meta-spacer {
  flex: 1;
}

.op-link {
  font-size: 11.5px;
  color: #6366f1;
}

.feedback {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.feedback .anticon {
  color: #cbd5e1;
  cursor: pointer;
  transition: color 0.2s ease;
}

.feedback .anticon:hover,
.feedback .anticon.active {
  color: #6d28d9;
}

/* 阈值告警 */
.alert-banner {
  display: flex;
  gap: 8px;
  margin: 8px 0 2px;
  padding: 8px 10px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  color: #b45309;
  font-size: 12.5px;
  line-height: 1.7;
}

.alert-ico {
  margin-top: 2px;
}

.alert-body {
  flex: 1;
}

/* 结果可信度条 */
.trust-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin: 8px 0 2px;
  padding: 6px 10px;
  background: #f8fafc;
  border: 1px solid #eef0f7;
  border-radius: 8px;
  font-size: 11.5px;
  color: #64748b;
}

.trust-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.trust-item.plan {
  color: #6d28d9;
  cursor: help;
}

.trust-item.scope {
  color: #0d9488;
}

.trust-item.cache {
  color: #b45309;
}

.trust-item.warn {
  color: #b45309;
  cursor: help;
}

.plan-json {
  margin: 6px 0 2px;
  font-size: 11.5px;
  color: #64748b;
}

.plan-json summary {
  cursor: pointer;
  color: #6d28d9;
}

.plan-json pre {
  margin: 6px 0 0;
  padding: 8px 10px;
  max-height: 260px;
  overflow: auto;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 6px;
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}

.summary-block {
  margin: 8px 0 2px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #fffbeb;
  border: 1px solid #fde68a;
}

.summary-head {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 3px;
  font-size: 12px;
  font-weight: 600;
  color: #b45309;
}

.summary-text {
  font-size: 13px;
  color: #4b5563;
  line-height: 1.7;
  white-space: pre-wrap;
}

.collect-btn {
  margin-left: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #6366f1;
  font-weight: 600;
  font-size: 11.5px;
  padding: 2px 8px;
  border-radius: 999px;
  transition: all 0.2s ease;
}

.collect-btn:hover {
  background: rgba(99, 102, 241, 0.08);
}

.collect-btn .star {
  font-size: 12px;
}

.collect-btn.collected {
  color: #9aa0b4;
  cursor: default;
  background: rgba(148, 163, 184, 0.1);
}
</style>
