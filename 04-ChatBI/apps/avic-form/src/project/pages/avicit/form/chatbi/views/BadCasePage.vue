<template>
  <div class="badcase-page">
    <div class="stat-row">
      <div class="stat-card">
        <div class="stat-label">待处理</div>
        <div class="stat-value warn">{{ (stats.open || 0) + (stats.processing || 0) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已处理</div>
        <div class="stat-value ok">{{ stats.resolved || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">累计反馈</div>
        <div class="stat-value">{{ stats.total || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已转金句</div>
        <div class="stat-value purple">{{ stats.golden || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">平均处理(h)</div>
        <div class="stat-value">{{ stats.avgHours || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">SLA 超时</div>
        <div class="stat-value danger">{{ overdueCount }}</div>
      </div>
    </div>

    <div class="badcase-head">
      <div>
        <div class="badcase-title">Bad Case 反馈</div>
        <div class="badcase-sub">问题入口：归因、分派、处理，再把典型问题沉淀为金句回归资产</div>
      </div>
      <div class="badcase-actions">
        <a-select v-model="statusFilter" style="width: 120px" allow-clear placeholder="状态">
          <a-select-option value="OPEN">待处理</a-select-option>
          <a-select-option value="PROCESSING">处理中</a-select-option>
          <a-select-option value="RESOLVED">已处理</a-select-option>
          <a-select-option value="OVERDUE">SLA 超时</a-select-option>
        </a-select>
        <a-select v-model="causeFilter" style="width: 150px" allow-clear placeholder="归因">
          <a-select-option v-for="c in causeOptions" :key="c.value" :value="c.value">{{ c.label }}</a-select-option>
        </a-select>
        <a-input-search v-model="keyword" placeholder="搜索问题/回答/反馈" allow-clear style="width: 220px" />
        <a-button icon="file-text" @click="openWeekly">周报</a-button>
        <a-button icon="reload" :loading="loading" @click="load">刷新</a-button>
      </div>
    </div>

    <a-table
      :columns="columns"
      :data-source="filteredRows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="{ pageSize: 20, showSizeChanger: true, showTotal: t => `共 ${t} 条` }"
      :scroll="{ x: 1400 }"
    >
      <template slot="user" slot-scope="text, record">
        <span>{{ text || '—' }}</span>
        <a-tooltip :title="record.conversationId">
          <a-icon type="link" class="conv-icon" />
        </a-tooltip>
      </template>
      <template slot="question" slot-scope="text">
        <span class="cell-text" :title="text">{{ text || '—' }}</span>
      </template>
      <template slot="answer" slot-scope="text, record">
        <span class="cell-text muted" :title="answerText(record)">{{ answerText(record) }}</span>
      </template>
      <template slot="cause" slot-scope="text">
        <a-tag v-if="text" color="blue">{{ causeLabel(text) }}</a-tag>
        <span v-else class="muted">未归因</span>
      </template>
      <template slot="assignee" slot-scope="text">
        <span>{{ text || '未分派' }}</span>
      </template>
      <template slot="status" slot-scope="text, record">
        <a-tag :color="statusColor(text)">
          {{ statusLabel(text) }}
        </a-tag>
        <a-tag v-if="isOverdue(record)" color="red">SLA 超时</a-tag>
        <a-tag v-if="record.goldenFlag === 'Y'" color="purple">金句</a-tag>
      </template>
      <template slot="action" slot-scope="text, record">
        <a class="op-link" @click="openDetail(record)">详情</a>
        <template v-if="isOverdue(record)">
          <a-divider type="vertical" />
          <a class="op-link danger" @click="copyReminder(record)">提醒</a>
        </template>
        <template v-if="record.status !== 'RESOLVED' || record.goldenFlag !== 'Y'">
          <a-divider type="vertical" />
          <a v-if="record.status !== 'RESOLVED'" class="op-link" @click="resolve(record)">标记处理</a>
          <a-divider v-if="record.status !== 'RESOLVED' && record.goldenFlag !== 'Y'" type="vertical" />
          <a v-if="record.goldenFlag !== 'Y'" class="op-link golden" @click="toGolden(record)">转金句</a>
        </template>
      </template>
    </a-table>

    <a-drawer
      title="Bad Case 详情"
      :width="780"
      :visible="detailVisible"
      @close="detailVisible = false"
    >
      <template v-if="detail">
        <div class="d-block">
          <div class="d-label">用户问题</div>
          <div class="d-question">{{ detail.question || '—' }}</div>
          <div v-if="detailResult.metricCode" class="d-metric">
            指标：{{ detailResult.metricCode }} {{ detailResult.metricName || '' }}
            <a class="metric-link" @click="$emit('navigate', 'metrics')">查看指标/版本</a>
          </div>
        </div>

        <div class="d-grid">
          <div class="d-cell">
            <div class="d-label">用户</div>
            <div class="d-val">{{ detail.userId || '—' }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">时间</div>
            <div class="d-val">{{ detail.createTime || '—' }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">状态</div>
            <div class="d-val">{{ statusLabel(detail.status) }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">金句</div>
            <div class="d-val">{{ detail.goldenFlag === 'Y' ? '已转入' : '未转入' }}</div>
          </div>
        </div>

        <div class="d-block">
          <div class="d-label">反馈原因</div>
          <div class="d-comment">{{ detail.commentText || '未填写原因' }}</div>
        </div>

        <div class="triage-block">
          <div class="d-label">归因与分派</div>
          <div class="triage-row">
            <a-select v-model="triageForm.rootCause" placeholder="归因分类" style="width: 170px">
              <a-select-option v-for="c in causeOptions" :key="c.value" :value="c.value">{{ c.label }}</a-select-option>
            </a-select>
            <a-input v-model="triageForm.assignee" placeholder="处理人" style="width: 140px" />
            <a-input v-model="triageForm.dueTime" placeholder="期望完成 YYYY-MM-DD" style="width: 190px" />
            <a-button type="primary" size="small" :loading="triageSaving" @click="saveTriage">保存分派</a-button>
          </div>
        </div>

        <div class="d-block">
          <div class="d-label">系统回答</div>
          <div class="d-answer">{{ detailAnswer }}</div>
        </div>

        <div class="d-block" v-if="resultPreview">
          <div class="d-label">结果预览（前 20 行）</div>
          <pre class="d-preview">{{ resultPreview }}</pre>
        </div>

        <div class="d-block">
          <div class="d-label">执行 SQL / 受控模板</div>
          <pre class="d-sql">{{ detailSql }}</pre>
        </div>

        <div class="d-block" v-if="detailPlan">
          <div class="d-label">分析计划</div>
          <pre class="d-sql">{{ detailPlan }}</pre>
        </div>

        <details class="raw-json" v-if="detail.resultJson">
          <summary>查看完整结果 JSON</summary>
          <pre>{{ detail.resultJson }}</pre>
        </details>

        <div class="d-footer">
          <a-button v-if="detail.status !== 'RESOLVED'" :loading="acting" @click="resolve(detail)">标记已处理</a-button>
          <a-button v-if="detail.goldenFlag !== 'Y'" type="primary" :loading="acting" @click="toGolden(detail)">转金句回归集</a-button>
        </div>
      </template>
    </a-drawer>

    <a-drawer title="Bad Case 周报" :width="720" :visible="weeklyVisible" @close="weeklyVisible = false">
      <template v-if="weekly">
        <div class="week-grid">
          <div class="week-cell"><span>总数</span><b>{{ weekly.total }}</b></div>
          <div class="week-cell"><span>待处理</span><b class="warn">{{ weekly.open + weekly.processing }}</b></div>
          <div class="week-cell"><span>SLA 超时</span><b class="danger">{{ weekly.overdue }}</b></div>
          <div class="week-cell"><span>近 7 日新增</span><b>{{ weekly.weekNew }}</b></div>
          <div class="week-cell"><span>近 7 日解决</span><b class="ok">{{ weekly.weekResolved }}</b></div>
          <div class="week-cell"><span>转金句</span><b class="purple">{{ weekly.golden }}</b></div>
          <div class="week-cell"><span>复发率</span><b class="danger">{{ weekly.recurringRate }}%</b></div>
        </div>

        <div class="week-section">
          <div class="week-title">近 7 日新增趋势</div>
          <div v-for="d in weekly.daily" :key="d.day" class="week-row">
            <span>{{ d.day }}</span><b>{{ d.count }}</b>
          </div>
        </div>

        <div class="week-section">
          <div class="week-title">归因分布</div>
          <div v-if="!weekly.categories.length" class="week-empty">暂无归因</div>
          <div v-for="c in weekly.categories" :key="c.name" class="week-row">
            <span>{{ c.name }}</span><b>{{ c.count }}</b>
          </div>
        </div>

        <div class="week-section">
          <div class="week-title">处理人分布</div>
          <div v-if="!weekly.assignees.length" class="week-empty">暂无分派</div>
          <div v-for="a in weekly.assignees" :key="a.name" class="week-row">
            <span>{{ a.name }}</span><b>{{ a.count }}</b>
          </div>
        </div>

        <div class="week-section">
          <div class="week-title">复发问题（同题多次反馈）</div>
          <div v-if="!weekly.recurring.length" class="week-empty">暂无复发问题</div>
          <div v-for="q in weekly.recurring" :key="q.question" class="week-row recurring">
            <span :title="q.question">{{ q.question }}</span><b>{{ q.count }} 次</b>
          </div>
        </div>

        <div class="d-footer">
          <a-button type="primary" icon="download" @click="exportWeekly">导出 CSV</a-button>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import {
  fetchBadCases, fetchBadCaseStats, resolveBadCase, convertBadCaseToGolden, triageBadCase
} from '../data/chatbiBadCaseService'

export default {
  name: 'BadCasePage',
  data() {
    return {
      loading: false,
      acting: false,
      triageSaving: false,
      keyword: '',
      statusFilter: undefined,
      causeFilter: undefined,
      rows: [],
      stats: {},
      detailVisible: false,
      detail: null,
      weeklyVisible: false,
      weekly: null,
      triageForm: { rootCause: undefined, assignee: '', dueTime: '' },
      causeOptions: [
        { value: 'METRIC_MISSING', label: '指标缺失' },
        { value: 'METRIC_MATCH', label: '指标匹配错' },
        { value: 'OPERATOR', label: '算子/计划错' },
        { value: 'DATA', label: '数据/口径错' },
        { value: 'DISPLAY', label: '展示/格式' },
        { value: 'OTHER', label: '其他' }
      ],
      columns: [
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 155 },
        { title: '用户', dataIndex: 'userId', key: 'userId', width: 110, scopedSlots: { customRender: 'user' } },
        { title: '用户问题', dataIndex: 'question', key: 'question', width: 230, scopedSlots: { customRender: 'question' } },
        { title: '系统回答', dataIndex: 'answer', key: 'answer', width: 260, scopedSlots: { customRender: 'answer' } },
        { title: '归因', dataIndex: 'rootCause', key: 'rootCause', width: 120, scopedSlots: { customRender: 'cause' } },
        { title: '处理人', dataIndex: 'assignee', key: 'assignee', width: 100, scopedSlots: { customRender: 'assignee' } },
        { title: 'SLA', dataIndex: 'dueTime', key: 'dueTime', width: 150 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 160, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 180, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    filteredRows() {
      const k = (this.keyword || '').trim().toLowerCase()
      return this.rows.filter(r => {
        if (this.statusFilter === 'OVERDUE') {
          if (!this.isOverdue(r)) return false
        } else if (this.statusFilter && r.status !== this.statusFilter) {
          return false
        }
        if (this.causeFilter && r.rootCause !== this.causeFilter) return false
        if (!k) return true
        return [r.question, this.answerText(r), r.commentText, r.userId]
          .some(v => (v || '').toLowerCase().includes(k))
      })
    },
    overdueCount() {
      return this.rows.filter(r => this.isOverdue(r)).length
    },
    detailResult() {
      if (!this.detail || !this.detail.resultJson) return {}
      try {
        return JSON.parse(this.detail.resultJson)
      } catch (e) {
        return {}
      }
    },
    detailAnswer() {
      const r = this.detailResult
      if (r.error) return '错误：' + r.error
      const parts = []
      if (r.thought) parts.push(r.thought)
      if (r.summary) parts.push(r.summary)
      if (r.rowCount != null) parts.push('返回 ' + r.rowCount + ' 行')
      return parts.join('\n') || (this.detail && this.detail.answer) || '—'
    },
    detailSql() {
      const r = this.detailResult
      return r.finalSql || r.sql || '（未生成 SQL，可能是指标 API 路径）'
    },
    detailPlan() {
      const raw = this.detailResult && this.detailResult.planJson
      if (!raw) return ''
      try {
        return JSON.stringify(JSON.parse(raw), null, 2)
      } catch (e) {
        return raw
      }
    },
    resultPreview() {
      const r = this.detailResult
      if (!r || !r.columns || !r.rows) return ''
      const lines = [r.columns.join(' | ')]
      r.rows.slice(0, 20).forEach(row => lines.push(row.join(' | ')))
      if (r.rows.length > 20) lines.push('... 共 ' + r.rows.length + ' 行')
      return lines.join('\n')
    }
  },
  created() {
    this.load()
  },
  methods: {
    statusLabel(s) {
      if (s === 'RESOLVED') return '已处理'
      if (s === 'PROCESSING') return '处理中'
      return '待处理'
    },
    statusColor(s) {
      if (s === 'RESOLVED') return 'green'
      if (s === 'PROCESSING') return 'blue'
      return 'orange'
    },
    causeLabel(v) {
      const c = this.causeOptions.find(x => x.value === v)
      return c ? c.label : v
    },
    answerText(record) {
      const raw = record && record.resultJson
      if (raw) {
        try {
          const r = JSON.parse(raw)
          const parts = []
          if (r.thought) parts.push(r.thought)
          if (r.rowCount != null) parts.push(`返回 ${r.rowCount} 行`)
          if (r.error) parts.push(`错误：${r.error}`)
          if (parts.length) return parts.join('；').slice(0, 300)
        } catch (e) {
          // 结果快照不是合法 JSON 时退回消息内容
        }
      }
      return (record && record.answer) || '—'
    },
    async load() {
      this.loading = true
      try {
        const [rows, stats] = await Promise.all([fetchBadCases(200), fetchBadCaseStats()])
        this.rows = rows
        this.stats = stats || {}
        if (this.detail) {
          this.detail = this.rows.find(r => r.id === this.detail.id) || this.detail
        }
      } catch (e) {
        this.$message.error('Bad Case 加载失败: ' + (e.message || '未知错误'))
      } finally {
        this.loading = false
      }
    },
    openDetail(record) {
      this.detail = record
      this.triageForm = {
        rootCause: record.rootCause,
        assignee: record.assignee || '',
        dueTime: record.dueTime ? String(record.dueTime).slice(0, 10) : ''
      }
      this.detailVisible = true
    },
    isOverdue(record) {
      if (!record || record.status === 'RESOLVED' || !record.dueTime) return false
      const due = new Date(String(record.dueTime).replace(' ', 'T'))
      return !isNaN(due.getTime()) && due.getTime() < Date.now()
    },
    openWeekly() {
      this.weekly = this.buildWeekly()
      this.weeklyVisible = true
    },
    async copyReminder(record) {
      const text = '【ChatBI Bad Case 提醒】#' + record.id
        + ' 已 SLA 超时；问题：' + (record.question || '—')
        + '；处理人：' + (record.assignee || '未分派')
        + '；期望完成：' + (record.dueTime || '未设置')
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          const ta = document.createElement('textarea')
          ta.value = text
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          document.body.removeChild(ta)
        }
        this.$message.success('提醒内容已复制，可发送给处理人')
      } catch (e) {
        this.$message.warning('复制失败，请手动查看详情')
      }
    },
    buildWeekly() {
      const rows = this.rows || []
      const cats = {}
      const assignees = {}
      const questions = {}
      const weekStart = Date.now() - 6 * 24 * 3600 * 1000
      let weekNew = 0
      let weekResolved = 0
      const dailyMap = {}
      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        dailyMap[d.toISOString().slice(0, 10)] = 0
      }
      rows.forEach(r => {
        const cat = r.rootCause ? this.causeLabel(r.rootCause) : '未归因'
        cats[cat] = (cats[cat] || 0) + 1
        const who = r.assignee || '未分派'
        assignees[who] = (assignees[who] || 0) + 1
        if (r.question) questions[r.question] = (questions[r.question] || 0) + 1
        const created = r.createTime ? new Date(String(r.createTime).replace(' ', 'T')).getTime() : 0
        if (created >= weekStart) weekNew++
        if (r.createTime && dailyMap[r.createTime.slice(0, 10)] != null) {
          dailyMap[r.createTime.slice(0, 10)]++
        }
        const resolved = r.resolvedTime ? new Date(String(r.resolvedTime).replace(' ', 'T')).getTime() : 0
        if (resolved >= weekStart) weekResolved++
      })
      const recurringRows = rows.filter(r => r.question && questions[r.question] > 1)
      const recurringRate = rows.length ? Math.round(recurringRows.length * 1000 / rows.length) / 10 : 0
      const toList = obj => Object.keys(obj)
        .map(name => ({ name, count: obj[name] }))
        .sort((a, b) => b.count - a.count)
      return {
        total: rows.length,
        open: rows.filter(r => r.status === 'OPEN').length,
        processing: rows.filter(r => r.status === 'PROCESSING').length,
        resolved: rows.filter(r => r.status === 'RESOLVED').length,
        overdue: rows.filter(r => this.isOverdue(r)).length,
        golden: rows.filter(r => r.goldenFlag === 'Y').length,
        weekNew,
        weekResolved,
        recurringRate,
        daily: Object.keys(dailyMap).sort().map(day => ({ day, count: dailyMap[day] })),
        categories: toList(cats),
        assignees: toList(assignees),
        recurring: Object.keys(questions)
          .filter(q => questions[q] > 1)
          .map(question => ({ question, count: questions[question] }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 20)
      }
    },
    exportWeekly() {
      if (!this.weekly) return
      const w = this.weekly
      const lines = [['类型', '名称', '数量']]
      lines.push(['汇总', '总数', w.total])
      lines.push(['汇总', '待处理', w.open + w.processing])
      lines.push(['汇总', '已处理', w.resolved])
      lines.push(['汇总', 'SLA超时', w.overdue])
      lines.push(['汇总', '近7日新增', w.weekNew])
      lines.push(['汇总', '近7日解决', w.weekResolved])
      lines.push(['汇总', '转金句', w.golden])
      w.categories.forEach(c => lines.push(['归因', c.name, c.count]))
      w.assignees.forEach(a => lines.push(['处理人', a.name, a.count]))
      w.recurring.forEach(q => lines.push(['复发问题', q.question, q.count]))
      const csv = '\ufeff' + lines.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'chatbi_badcase_weekly_' + new Date().toISOString().slice(0, 10) + '.csv'
      a.click()
      URL.revokeObjectURL(url)
    },
    async saveTriage() {
      this.triageSaving = true
      try {
        await triageBadCase(this.detail.id, this.triageForm)
        this.$message.success('归因/分派已保存')
        await this.load()
      } catch (e) {
        this.$message.error('保存失败: ' + (e.message || '未知错误'))
      } finally {
        this.triageSaving = false
      }
    },
    async resolve(record) {
      if (this.acting) return
      this.acting = true
      try {
        await resolveBadCase(record.id)
        this.$message.success('已标记处理')
        await this.load()
      } catch (e) {
        this.$message.error('标记失败: ' + (e.message || '未知错误'))
      } finally {
        this.acting = false
      }
    },
    async toGolden(record) {
      if (this.acting) return
      this.acting = true
      try {
        await convertBadCaseToGolden(record.id)
        this.$message.success('已转入金句回归集（DRAFT）')
        await this.load()
      } catch (e) {
        this.$message.error('转金句失败: ' + (e.message || '未知错误'))
      } finally {
        this.acting = false
      }
    }
  }
}
</script>

<style scoped>
.badcase-page {
  padding: 16px 18px;
}
.stat-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(120px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.stat-card {
  padding: 10px 14px;
  background: #fff;
  border: 1px solid #eef0f7;
  border-radius: 8px;
}
.stat-label {
  font-size: 12px;
  color: #8b8fa3;
}
.stat-value {
  margin-top: 2px;
  font-size: 22px;
  font-weight: 600;
  color: #1f2937;
}
.stat-value.warn { color: #d97706; }
.stat-value.ok { color: #059669; }
.stat-value.purple { color: #7c3aed; }
.stat-value.danger { color: #dc2626; }
.badcase-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}
.badcase-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}
.badcase-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #8b8fa3;
}
.badcase-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cell-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cell-text.muted { color: #64748b; }
.muted { color: #94a3b8; }
.conv-icon { margin-left: 4px; color: #2563eb; }
.op-link { color: #2563eb; cursor: pointer; }
.op-link.golden { color: #7c3aed; }
.op-link.danger { color: #dc2626; }
.d-block { margin-bottom: 16px; }
.d-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; margin-bottom: 16px; }
.d-label { font-size: 12px; color: #8b8fa3; margin-bottom: 4px; }
.d-question { font-size: 14px; color: #1f2937; line-height: 1.6; }
.d-metric { margin-top: 4px; font-size: 12px; color: #7c3aed; }
.metric-link { margin-left: 8px; color: #2563eb; }
.d-comment { padding: 8px 10px; background: #fff7ed; border-radius: 6px; color: #b45309; }
.d-answer { padding: 8px 10px; background: #f8fafc; border-radius: 6px; color: #334155; white-space: pre-wrap; line-height: 1.6; }
.d-preview, .d-sql {
  margin: 0; padding: 10px; max-height: 300px; overflow: auto;
  background: #0f172a; color: #e2e8f0; border-radius: 6px;
  font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-all;
}
.triage-block {
  margin-bottom: 16px; padding: 10px; background: #f8fafc; border: 1px solid #eef0f7; border-radius: 8px;
}
.triage-row { display: flex; gap: 8px; flex-wrap: wrap; }
.raw-json { margin-top: 12px; font-size: 12px; color: #64748b; }
.raw-json pre { max-height: 240px; overflow: auto; padding: 8px; background: #f1f5f9; border-radius: 6px; font-size: 11px; }
.d-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
.week-grid {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px;
}
.week-cell {
  padding: 10px; background: #f8fafc; border: 1px solid #eef0f7; border-radius: 8px;
}
.week-cell span { display: block; font-size: 12px; color: #8b8fa3; }
.week-cell b { font-size: 18px; color: #1f2937; }
.week-cell b.warn { color: #d97706; }
.week-cell b.danger { color: #dc2626; }
.week-cell b.ok { color: #059669; }
.week-cell b.purple { color: #7c3aed; }
.week-section { margin-bottom: 16px; }
.week-title { margin-bottom: 6px; font-size: 13px; font-weight: 600; color: #334155; }
.week-row {
  display: flex; justify-content: space-between; gap: 12px;
  padding: 5px 0; border-bottom: 1px dashed #eef0f7; font-size: 12px; color: #475569;
}
.week-row.recurring span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 560px; }
.week-empty { font-size: 12px; color: #94a3b8; }
</style>
