<template>
  <div class="golden-page">
    <div class="golden-head">
      <div>
        <div class="golden-title">金句回归集</div>
        <div class="golden-sub">Bad Case 沉淀的回归资产：补充期望算子/行数/列，激活后纳入发布前跑批</div>
      </div>
      <div class="golden-actions">
        <a-input-search v-model="keyword" placeholder="搜索问题/期望" allow-clear style="width: 240px" />
        <a-button icon="reload" :loading="loading" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="golden-stats">
      <div class="g-stat"><span>ACTIVE 金句</span><b>{{ stats.activeTotal || 0 }}</b></div>
      <div class="g-stat"><span>最近通过率</span><b class="ok">{{ stats.passRate || 0 }}%</b></div>
      <div class="g-stat"><span>失败</span><b class="bad">{{ stats.failed || 0 }}</b></div>
      <div class="g-stat"><span>最近跑批</span><b class="time">{{ stats.lastRunTime || '未跑' }}</b></div>
    </div>

    <div class="golden-trend" v-if="stats.trend && stats.trend.length">
      <span class="trend-label">近 7 日：</span>
      <span v-for="t in stats.trend" :key="t.day" class="trend-item">
        {{ t.day }} <b>{{ t.passed }}/{{ t.total }}</b>
      </span>
    </div>

    <a-table
      :columns="columns"
      :data-source="filteredRows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="{ pageSize: 20, showSizeChanger: true, showTotal: t => `共 ${t} 条` }"
      :scroll="{ x: 1320 }"
    >
      <template slot="question" slot-scope="text">
        <span class="cell-text" :title="text">{{ text || '—' }}</span>
      </template>
      <template slot="status" slot-scope="text">
        <a-tag :color="text === 'ACTIVE' ? 'green' : 'orange'">{{ text === 'ACTIVE' ? '已激活' : '草稿' }}</a-tag>
      </template>
      <template slot="active" slot-scope="text, record">
        <a-switch
          :checked="text === 'Y'"
          :disabled="record.status !== 'ACTIVE'"
          @change="v => toggleActive(record, v)"
        />
      </template>
      <template slot="lastRun" slot-scope="text, record">
        <a-tag v-if="text === 'PASS'" color="green">通过</a-tag>
        <a-tag v-else-if="text === 'FAIL'" color="red">失败</a-tag>
        <span v-else class="muted">未跑</span>
        <div v-if="record.lastRunNote" class="run-note" :title="record.lastRunNote">{{ record.lastRunNote }}</div>
        <div v-if="record.lastRunTime" class="run-time">{{ record.lastRunTime }}</div>
      </template>
      <template slot="action" slot-scope="text, record">
        <a class="op-link" @click="openEdit(record)">编辑</a>
        <a-divider type="vertical" />
        <a class="op-link" @click="openSource(record)">来源</a>
      </template>
    </a-table>

    <a-drawer
      title="编辑金句"
      :width="640"
      :visible="editVisible"
      @close="editVisible = false"
    >
      <template v-if="form">
        <div class="form-item">
          <div class="form-label">问题</div>
          <a-textarea v-model="form.question" :rows="3" :maxlength="2000" />
        </div>
        <div class="form-item">
          <div class="form-label">期望算子 / 口径</div>
          <a-input v-model="form.expectedOperator" placeholder="如：SUM(任务量)、compare、share" />
        </div>
        <div class="form-item">
          <div class="form-label">前置会话问题（多轮用例）</div>
          <a-input v-model="form.setupQuestions" placeholder="多个问题用 | 分隔；单轮留空" />
        </div>
        <div class="form-grid">
          <div class="form-item">
            <div class="form-label">期望行数</div>
            <a-input v-model="form.expectedRows" placeholder="如：4 或 >=55" />
          </div>
          <div class="form-item">
            <div class="form-label">期望列</div>
            <a-input v-model="form.expectedColumns" placeholder="如：责任人/任务量合计" />
          </div>
        </div>
        <div class="form-item">
          <div class="form-label">备注 / 期望结果</div>
          <a-textarea v-model="form.expectedNote" :rows="3" :maxlength="2000" />
        </div>
        <div class="form-grid">
          <div class="form-item">
            <div class="form-label">状态</div>
            <a-select v-model="form.status" style="width: 100%">
              <a-select-option value="DRAFT">草稿</a-select-option>
              <a-select-option value="ACTIVE">已激活</a-select-option>
            </a-select>
          </div>
          <div class="form-item">
            <div class="form-label">启用</div>
            <a-switch v-model="form.activeBool" />
          </div>
        </div>
        <div v-if="form.lastRunStatus" class="run-info">
          <div class="form-label">最近跑批</div>
          <a-tag :color="form.lastRunStatus === 'PASS' ? 'green' : 'red'">
            {{ form.lastRunStatus === 'PASS' ? '通过' : '失败' }}
          </a-tag>
          <span class="run-info-text">{{ form.lastRunTime }}</span>
          <div v-if="form.lastRunNote" class="run-note">{{ form.lastRunNote }}</div>
        </div>
        <div class="form-footer">
          <a-button @click="editVisible = false">取消</a-button>
          <a-button type="primary" :loading="saving" @click="save">保存</a-button>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import { fetchGoldenCases, fetchGoldenRunStats, updateGoldenCase } from '../data/chatbiBadCaseService'

export default {
  name: 'GoldenCasePage',
  data() {
    return {
      loading: false,
      saving: false,
      keyword: '',
      rows: [],
      stats: { activeTotal: 0, passRate: 0, failed: 0, lastRunTime: '', trend: [] },
      editVisible: false,
      form: null,
      columns: [
        { title: '问题', dataIndex: 'question', key: 'question', width: 300, scopedSlots: { customRender: 'question' } },
        { title: '期望算子', dataIndex: 'expectedOperator', key: 'expectedOperator', width: 140 },
        { title: '期望行数', dataIndex: 'expectedRows', key: 'expectedRows', width: 100 },
        { title: '期望列', dataIndex: 'expectedColumns', key: 'expectedColumns', width: 180, ellipsis: true },
        { title: '来源', dataIndex: 'source', key: 'source', width: 100 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '启用', dataIndex: 'active', key: 'active', width: 80, scopedSlots: { customRender: 'active' } },
        { title: '最近跑批', dataIndex: 'lastRunStatus', key: 'lastRun', width: 190, scopedSlots: { customRender: 'lastRun' } },
        { title: '更新人', dataIndex: 'updatedBy', key: 'updatedBy', width: 100 },
        { title: '更新时间', dataIndex: 'updateTime', key: 'updateTime', width: 155 },
        { title: '操作', key: 'action', width: 120, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    filteredRows() {
      const k = (this.keyword || '').trim().toLowerCase()
      if (!k) return this.rows
      return this.rows.filter(r => [r.question, r.expectedNote, r.expectedOperator, r.expectedColumns]
        .some(v => (v || '').toLowerCase().includes(k)))
    }
  },
  created() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const [rows, stats] = await Promise.all([fetchGoldenCases(200), fetchGoldenRunStats()])
        this.rows = rows
        this.stats = stats || this.stats
      } catch (e) {
        this.$message.error('金句加载失败: ' + (e.message || '未知错误'))
      } finally {
        this.loading = false
      }
    },
    openSource(record) {
      this.$emit('navigate', record.source === 'UP_CANDIDATE' ? 'candidates' : 'badcases')
    },
    openEdit(record) {
      this.form = {
        ...record,
        activeBool: record.active === 'Y'
      }
      this.editVisible = true
    },
    async save() {
      this.saving = true
      try {
        await updateGoldenCase(this.form.id, {
          ...this.form,
          active: this.form.activeBool ? 'Y' : 'N'
        })
        this.$message.success('金句已保存')
        this.editVisible = false
        await this.load()
      } catch (e) {
        this.$message.error('保存失败: ' + (e.message || '未知错误'))
      } finally {
        this.saving = false
      }
    },
    async toggleActive(record, checked) {
      try {
        await updateGoldenCase(record.id, {
          ...record,
          active: checked ? 'Y' : 'N',
          status: 'ACTIVE'
        })
        this.$message.success(checked ? '已启用' : '已停用')
        await this.load()
      } catch (e) {
        this.$message.error('操作失败: ' + (e.message || '未知错误'))
      }
    }
  }
}
</script>

<style scoped>
.golden-page { padding: 16px 18px; }
.golden-head {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 16px; margin-bottom: 14px;
}
.golden-title { font-size: 16px; font-weight: 600; color: #1f2937; }
.golden-sub { margin-top: 4px; font-size: 12px; color: #8b8fa3; }
.golden-actions { display: flex; align-items: center; gap: 8px; }
.golden-stats {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 10px;
}
.g-stat {
  padding: 10px 14px; background: #fff; border: 1px solid #eef0f7; border-radius: 8px;
}
.g-stat span { display: block; font-size: 12px; color: #8b8fa3; }
.g-stat b { font-size: 20px; color: #1f2937; }
.g-stat b.ok { color: #059669; }
.g-stat b.bad { color: #dc2626; }
.g-stat b.time { font-size: 13px; font-weight: 500; color: #475569; }
.golden-trend {
  display: flex; align-items: center; flex-wrap: wrap; gap: 10px;
  margin-bottom: 12px; padding: 8px 12px; background: #f8fafc; border-radius: 6px;
  font-size: 12px; color: #64748b;
}
.trend-item b { color: #334155; }
.run-note {
  max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  margin-top: 2px; font-size: 11px; color: #dc2626;
}
.run-time { margin-top: 2px; font-size: 11px; color: #94a3b8; }
.run-info { margin-bottom: 14px; padding: 10px; background: #f8fafc; border-radius: 6px; }
.run-info-text { margin-left: 8px; font-size: 12px; color: #64748b; }
.cell-text { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.op-link { color: #2563eb; cursor: pointer; }
.form-item { margin-bottom: 14px; }
.form-label { margin-bottom: 4px; font-size: 12px; color: #8b8fa3; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.form-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
</style>
