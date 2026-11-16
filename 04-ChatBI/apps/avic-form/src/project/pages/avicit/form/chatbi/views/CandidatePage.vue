<template>
  <div class="candidate-page">
    <div class="candidate-head">
      <div>
        <div class="candidate-title">点赞候选</div>
        <div class="candidate-sub">用户点“大拇指”的回答不会自动进入回归集；运营确认后转 DRAFT 金句</div>
      </div>
      <div class="candidate-actions">
        <a-input-search v-model="keyword" placeholder="搜索问题/回答/反馈" allow-clear style="width: 240px" />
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
      :scroll="{ x: 1150 }"
    >
      <template slot="question" slot-scope="text">
        <span class="cell-text" :title="text">{{ text || '—' }}</span>
      </template>
      <template slot="answer" slot-scope="text, record">
        <span class="cell-text muted" :title="answerText(record)">{{ answerText(record) }}</span>
      </template>
      <template slot="golden" slot-scope="text">
        <a-tag v-if="text === 'Y'" color="purple">已转金句</a-tag>
        <a-tag v-else color="orange">待确认</a-tag>
      </template>
      <template slot="action" slot-scope="text, record">
        <a class="op-link" @click="openDetail(record)">详情</a>
        <template v-if="record.goldenFlag !== 'Y'">
          <a-divider type="vertical" />
          <a class="op-link golden" @click="toGolden(record)">转金句</a>
        </template>
      </template>
    </a-table>

    <a-drawer title="点赞候选详情" :width="760" :visible="detailVisible" @close="detailVisible = false">
      <template v-if="detail">
        <div class="d-block">
          <div class="d-label">用户问题</div>
          <div class="d-question">{{ detail.question || '—' }}</div>
        </div>
        <div class="d-grid">
          <div class="d-cell"><div class="d-label">用户</div><div class="d-val">{{ detail.userId || '—' }}</div></div>
          <div class="d-cell"><div class="d-label">时间</div><div class="d-val">{{ detail.createTime || '—' }}</div></div>
          <div class="d-cell"><div class="d-label">反馈</div><div class="d-val">点赞</div></div>
          <div class="d-cell"><div class="d-label">金句</div><div class="d-val">{{ detail.goldenFlag === 'Y' ? '已转入' : '未转入' }}</div></div>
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
          <a-button v-if="detail.goldenFlag !== 'Y'" type="primary" :loading="acting" @click="toGolden(detail)">
            转金句回归集（DRAFT）
          </a-button>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import { fetchUpCases, convertBadCaseToGolden } from '../data/chatbiBadCaseService'

export default {
  name: 'CandidatePage',
  data() {
    return {
      loading: false,
      acting: false,
      keyword: '',
      rows: [],
      detailVisible: false,
      detail: null,
      columns: [
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 155 },
        { title: '用户', dataIndex: 'userId', key: 'userId', width: 110 },
        { title: '用户问题', dataIndex: 'question', key: 'question', width: 260, scopedSlots: { customRender: 'question' } },
        { title: '系统回答', dataIndex: 'answer', key: 'answer', width: 320, scopedSlots: { customRender: 'answer' } },
        { title: '状态', dataIndex: 'goldenFlag', key: 'golden', width: 110, scopedSlots: { customRender: 'golden' } },
        { title: '操作', key: 'action', width: 140, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    filteredRows() {
      const k = (this.keyword || '').trim().toLowerCase()
      if (!k) return this.rows
      return this.rows.filter(r => [r.question, this.answerText(r), r.userId]
        .some(v => (v || '').toLowerCase().includes(k)))
    },
    detailResult() {
      if (!this.detail || !this.detail.resultJson) return {}
      try { return JSON.parse(this.detail.resultJson) } catch (e) { return {} }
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
      try { return JSON.stringify(JSON.parse(raw), null, 2) } catch (e) { return raw }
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
          // ignore
        }
      }
      return (record && record.answer) || '—'
    },
    async load() {
      this.loading = true
      try {
        this.rows = await fetchUpCases(200)
        if (this.detail) {
          this.detail = this.rows.find(r => r.id === this.detail.id) || this.detail
        }
      } catch (e) {
        this.$message.error('点赞候选加载失败: ' + (e.message || '未知错误'))
      } finally {
        this.loading = false
      }
    },
    openDetail(record) {
      this.detail = record
      this.detailVisible = true
    },
    async toGolden(record) {
      if (this.acting) return
      this.acting = true
      try {
        await convertBadCaseToGolden(record.id)
        this.$message.success('已转入金句回归集（DRAFT），请补充期望后激活')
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
.candidate-page { padding: 16px 18px; }
.candidate-head {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 16px; margin-bottom: 14px;
}
.candidate-title { font-size: 16px; font-weight: 600; color: #1f2937; }
.candidate-sub { margin-top: 4px; font-size: 12px; color: #8b8fa3; }
.candidate-actions { display: flex; align-items: center; gap: 8px; }
.cell-text { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cell-text.muted { color: #64748b; }
.op-link { color: #2563eb; cursor: pointer; }
.op-link.golden { color: #7c3aed; }
.d-block { margin-bottom: 16px; }
.d-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; margin-bottom: 16px; }
.d-label { font-size: 12px; color: #8b8fa3; margin-bottom: 4px; }
.d-question { font-size: 14px; color: #1f2937; line-height: 1.6; }
.d-answer {
  padding: 8px 10px; background: #f8fafc; border-radius: 6px;
  color: #334155; white-space: pre-wrap; line-height: 1.6;
}
.d-preview, .d-sql {
  margin: 0; padding: 10px; max-height: 300px; overflow: auto;
  background: #0f172a; color: #e2e8f0; border-radius: 6px;
  font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-all;
}
.raw-json { margin-top: 12px; font-size: 12px; color: #64748b; }
.raw-json pre { max-height: 240px; overflow: auto; padding: 8px; background: #f1f5f9; border-radius: 6px; font-size: 11px; }
.d-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
</style>
