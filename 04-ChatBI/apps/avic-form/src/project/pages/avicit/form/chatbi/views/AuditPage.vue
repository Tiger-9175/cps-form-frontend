<template>
  <div class="audit-page">
    <!-- 筛选栏 -->
    <div class="audit-filter">
      <a-radio-group v-model="statusFilter" size="small" @change="onFilter">
        <a-radio-button value="">全部</a-radio-button>
        <a-radio-button value="SUCCESS">成功</a-radio-button>
        <a-radio-button value="FAILED">失败</a-radio-button>
      </a-radio-group>
      <a-input-search
        v-model="keyword"
        placeholder="搜索问题关键词"
        style="width: 220px"
        size="small"
        @search="onFilter"
        allow-clear
      />
      <a-input
        v-model="userId"
        placeholder="用户ID"
        size="small"
        style="width: 120px"
        allow-clear
        @pressEnter="onFilter"
      />
      <a-input
        v-model="deptId"
        placeholder="部门ID"
        size="small"
        style="width: 120px"
        allow-clear
        @pressEnter="onFilter"
      />
      <a-range-picker
        v-model="dateRange"
        size="small"
        style="width: 230px"
        @change="onFilter"
      />
      <a-button size="small" icon="search" @click="onFilter">查询</a-button>
      <div class="filter-right">
        <span class="mini-stat">共 {{ total }} 条</span>
        <a-button size="small" icon="download" :loading="exporting" @click="exportCsv">导出</a-button>
        <a-button size="small" icon="reload" @click="load" :loading="loading" />
      </div>
    </div>

    <!-- 明细表 -->
    <div class="audit-table">
      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="onPage"
      >
        <template slot="status" slot-scope="text">
          <span class="st-badge" :class="text === 'SUCCESS' ? 'st-ok' : 'st-bad'">
            <i></i>{{ text === 'SUCCESS' ? '成功' : '失败' }}
          </span>
        </template>
        <template slot="question" slot-scope="text">
          <span class="q-text" :title="text">{{ text }}</span>
        </template>
        <template slot="duration" slot-scope="text">
          <span :class="text > 10000 ? 'dur-slow' : 'dur-text'">{{ text }} ms</span>
        </template>
        <template slot="mode" slot-scope="text">
          <a-tag class="mode-tag" v-if="text">{{ text }}</a-tag>
        </template>
        <template slot="createTime" slot-scope="text">
          <span class="time-text">{{ fmtTime(text) }}</span>
        </template>
        <template slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
        </template>
      </a-table>
    </div>

    <!-- 详情抽屉：SQL / 错误回放 -->
    <a-drawer
      title="问答详情"
      :width="640"
      :visible="detailVisible"
      @close="detailVisible = false"
    >
      <template v-if="detail">
        <div class="d-block">
          <div class="d-label">用户问题</div>
          <div class="d-question">{{ detail.question }}</div>
        </div>
        <div class="d-grid">
          <div class="d-cell">
            <div class="d-label">状态</div>
            <span class="st-badge" :class="detail.status === 'SUCCESS' ? 'st-ok' : 'st-bad'">
              <i></i>{{ detail.status === 'SUCCESS' ? '成功' : '失败' }}
            </span>
          </div>
          <div class="d-cell">
            <div class="d-label">耗时</div>
            <div class="d-val">{{ detail.durationMs }} ms</div>
          </div>
          <div class="d-cell">
            <div class="d-label">引擎</div>
            <div class="d-val">{{ detail.engineMode || '—' }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">返回行数</div>
            <div class="d-val">{{ detail.rowCount != null ? detail.rowCount : '—' }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">用户</div>
            <div class="d-val">{{ detail.userName || detail.userId || '—' }}</div>
          </div>
          <div class="d-cell">
            <div class="d-label">部门</div>
            <div class="d-val">{{ detail.deptId || '—' }}</div>
          </div>
        </div>
        <div class="d-block" v-if="detail.errorMsg">
          <div class="d-label d-label-err">错误信息(失败回放线索)</div>
          <pre class="d-err">{{ detail.errorMsg }}</pre>
        </div>
        <div class="d-block">
          <div class="d-label">执行的 SQL</div>
          <pre class="d-sql">{{ detail.sqlText || '（未生成，如指标API路径）' }}</pre>
        </div>
        <div class="d-block">
          <div class="d-label">会话 ID</div>
          <div class="d-val mono">{{ detail.sessionId || '—' }}</div>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import { fetchAuditList } from '../data/chatbiAdminService'

export default {
  name: 'AdminAuditPage',
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      page: 1,
      size: 15,
      statusFilter: '',
      keyword: '',
      userId: '',
      deptId: '',
      dateRange: [],
      exporting: false,
      detailVisible: false,
      detail: null,
      columns: [
        { title: '状态', dataIndex: 'status', key: 'status', width: 92, scopedSlots: { customRender: 'status' } },
        { title: '问题', dataIndex: 'question', key: 'question', scopedSlots: { customRender: 'question' }, ellipsis: true },
        { title: '耗时', dataIndex: 'durationMs', key: 'duration', width: 110, scopedSlots: { customRender: 'duration' } },
        { title: '引擎', dataIndex: 'engineMode', key: 'mode', width: 110, scopedSlots: { customRender: 'mode' } },
        { title: '用户', dataIndex: 'userName', key: 'userName', width: 100, ellipsis: true },
        { title: '部门', dataIndex: 'deptId', key: 'deptId', width: 100, ellipsis: true },
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 150, scopedSlots: { customRender: 'createTime' } },
        { title: '操作', key: 'action', width: 80, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    pagination() {
      return {
        current: this.page,
        pageSize: this.size,
        total: this.total,
        showSizeChanger: false,
        showTotal: t => `共 ${t} 条`
      }
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const data = await fetchAuditList({
          page: this.page,
          size: this.size,
          ...this.filterParams()
        })
        this.rows = data.list || []
        this.total = data.total || 0
      } catch (e) {
        this.$message.error('审计记录加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    filterParams() {
      const range = this.dateRange || []
      return {
        status: this.statusFilter,
        keyword: this.keyword,
        userId: this.userId,
        deptId: this.deptId,
        startTime: range[0] ? range[0].format('YYYY-MM-DD') : '',
        endTime: range[1] ? range[1].format('YYYY-MM-DD') : ''
      }
    },
    async exportCsv() {
      this.exporting = true
      try {
        const all = []
        let page = 1
        const size = 200
        let total = 0
        do {
          const data = await fetchAuditList({ page, size, ...this.filterParams() })
          all.push(...(data.list || []))
          total = data.total || 0
          page += 1
        } while (all.length < total && page <= 50)
        const esc = v => '"' + (v == null ? '' : String(v)).replace(/"/g, '""') + '"'
        const header = ['时间', '状态', '问题', '耗时(ms)', '引擎', '用户', '部门', '返回行数', '错误信息']
        const lines = [header.map(esc).join(',')]
        all.forEach(r => {
          lines.push([
            r.createTime, r.status, r.question, r.durationMs, r.engineMode,
            r.userName || r.userId, r.deptId, r.rowCount, r.errorMsg
          ].map(esc).join(','))
        })
        const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = '问答审计.csv'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
        this.$message.success(`已导出 ${all.length} 条`)
      } catch (e) {
        this.$message.error('导出失败: ' + e.message)
      } finally {
        this.exporting = false
      }
    },
    onFilter() {
      this.page = 1
      this.load()
    },
    onPage(p) {
      this.page = p.current
      this.load()
    },
    openDetail(record) {
      this.detail = record
      this.detailVisible = true
    },
    fmtTime(v) {
      return v ? String(v).replace('T', ' ').slice(0, 19) : ''
    }
  }
}
</script>

<style scoped>
.audit-page {
  max-width: 1280px;
}

.audit-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  margin-bottom: 14px;
}

.filter-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

.mini-stat {
  font-size: 12.5px;
  color: #8b8fa3;
}

.audit-table {
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e9ebf3;
  padding: 8px 4px 4px;
}

.q-text {
  color: #3a3f57;
}

.dur-text {
  font-variant-numeric: tabular-nums;
  color: #6b7080;
}

.dur-slow {
  font-variant-numeric: tabular-nums;
  color: #d97706;
  font-weight: 700;
}

.mode-tag {
  border-radius: 999px;
}

.time-text {
  font-variant-numeric: tabular-nums;
  color: #8b8fa3;
  font-size: 12.5px;
}

/* 状态徽章 */
.st-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 999px;
}

.st-badge i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.st-ok {
  color: #0d9488;
  background: rgba(13, 148, 136, 0.09);
}

.st-bad {
  color: #e11d48;
  background: rgba(225, 29, 72, 0.08);
}

/* 抽屉 */
.d-block {
  margin-bottom: 18px;
}

.d-label {
  font-size: 12px;
  font-weight: 700;
  color: #8b8fa3;
  margin-bottom: 6px;
  letter-spacing: 0.5px;
}

.d-label-err {
  color: #e11d48;
}

.d-question {
  font-size: 14.5px;
  font-weight: 600;
  color: #1f2337;
  background: #f6f7fb;
  border-radius: 10px;
  padding: 12px 14px;
  line-height: 1.6;
}

.d-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 18px;
}

.d-cell {
  background: #f8f9fc;
  border-radius: 10px;
  padding: 10px 12px;
}

.d-val {
  font-size: 14px;
  font-weight: 700;
  color: #2a2f47;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.d-val.mono {
  font-family: Consolas, Monaco, monospace;
  font-size: 11.5px;
  font-weight: 500;
}

.d-err {
  background: #fff1f2;
  color: #be123c;
  border: 1px solid #fecdd3;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-all;
}

.d-sql {
  background: #1e293b;
  color: #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
