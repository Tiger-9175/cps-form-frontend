<!--
  反馈中心：消费方提交的 badcase，按 OPEN → TRIAGED → FIXED → CLOSED 分诊。
-->
<template>
  <div class="an-page">
    <PageHead
      title="反馈中心"
      subtitle="接收用户/模型/RAG 对已发布数据集的反馈，完成受理、修复与关闭"
    >
      <template #extra>
        <a-button icon="reload" @click="load">刷新</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search
          v-model="filters.keyword"
          placeholder="标题 / 内容"
          style="width: 240px"
          @search="reload"
        />
        <a-select v-model="filters.status" style="width: 130px" allow-clear placeholder="状态" @change="reload">
          <a-select-option v-for="s in statusOptions" :key="s.code" :value="s.code">{{ s.name }}</a-select-option>
        </a-select>
      </div>
    </div>

    <div class="an-card">
      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 980 }"
        row-key="id"
        size="middle"
      >
        <div slot="fbTitle" slot-scope="text, record">
          <div class="fb-title">{{ record.title }}</div>
          <div class="fb-sub an-muted">#{{ record.id }} · 发布物 {{ record.releaseId || '-' }}</div>
        </div>
        <div slot="source" slot-scope="text">
          <a-tag>{{ sourceOf(text).name }}</a-tag>
        </div>
        <div slot="severity" slot-scope="text">
          <a-tag :color="severityOf(text).color">{{ severityOf(text).name }}</a-tag>
        </div>
        <div slot="status" slot-scope="text">
          <a-tag :color="statusOf(text).color">{{ statusOf(text).name }}</a-tag>
        </div>
        <div slot="createTime" slot-scope="text">
          <span class="an-muted">{{ fmtDate(text) }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
        </div>
      </a-table>
      <div class="fb-pager">
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          show-less-items
          :show-total="total => '共 ' + total + ' 条'"
          @change="onPageChange"
        />
      </div>
    </div>

    <a-drawer
      :visible="detailVisible"
      :width="760"
      :title="current ? current.title : '反馈详情'"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="detailVisible = false"
    >
      <div v-if="current">
        <div class="fb-detail-head">
          <div>
            <div class="fb-detail-title">{{ current.title }}</div>
            <div class="an-mono an-muted">#{{ current.id }} · 发布物 {{ current.releaseId || '-' }}</div>
          </div>
          <a-tag :color="statusOf(current.status).color">{{ statusOf(current.status).name }}</a-tag>
        </div>

        <div class="fb-grid">
          <div><span>来源</span><b>{{ sourceOf(current.source).name }}</b></div>
          <div><span>严重程度</span><b>{{ severityOf(current.severity).name }}</b></div>
          <div><span>提交人</span><b>{{ current.createBy || '-' }}</b></div>
          <div><span>提交时间</span><b>{{ fmtDate(current.createTime) }}</b></div>
          <div><span>数据集</span><b>{{ current.datasetId || '-' }}</b></div>
          <div><span>状态</span><b>{{ statusOf(current.status).name }}</b></div>
          <div><span>关联任务</span><b>{{ current.linkedTaskId || '-' }}</b></div>
        </div>

        <a-divider orientation="left">问题描述</a-divider>
        <pre class="fb-content">{{ current.content || '未填写' }}</pre>

        <a-divider orientation="left">处理</a-divider>
        <div class="fb-actions">
          <a-button
            v-if="current.status === 'OPEN'"
            type="primary"
            icon="check"
            @click="doTriage('TRIAGED')"
          >受理</a-button>
          <a-button
            v-if="current.status === 'TRIAGED'"
            type="primary"
            icon="tool"
            @click="doTriage('FIXED')"
          >标记修复</a-button>
          <a-button
            v-if="!current.linkedTaskId && current.status !== 'CLOSED'"
            icon="plus-circle"
            @click="doToTask(false)"
          >转为标注任务</a-button>
          <a-button
            v-if="!current.linkedTaskId && current.status !== 'CLOSED'"
            type="primary"
            icon="rocket"
            @click="openAssign"
          >转任务并指派</a-button>
          <a-button
            v-if="current.status !== 'CLOSED'"
            icon="stop"
            @click="doTriage('CLOSED')"
          >关闭</a-button>
          <span v-if="current.status === 'CLOSED'" class="an-muted">已关闭</span>
        </div>
      </div>
    </a-drawer>

    <a-modal
      v-model="assignVisible"
      title="转任务并指派"
      width="620"
      :confirm-loading="assignSaving"
      ok-text="创建并指派"
      @ok="submitAssign"
    >
      <a-form layout="vertical">
        <a-form-item label="标注员">
          <a-select
            :value="assignForm.assigneeId"
            @change="onAssigneeChange"
          >
            <a-select-option v-for="u in assignUsers" :key="u.id" :value="u.id">
              {{ u.name }}（{{ u.id }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="任务名称预览">
          <a-input :value="'补标-' + (current ? current.title : '')" disabled />
        </a-form-item>
      </a-form>
      <div class="fb-workload">
        <div class="fb-workload-title">当前负载</div>
        <a-table
          :columns="workloadColumns"
          :data-source="workloads"
          :loading="workloadLoading"
          :pagination="false"
          row-key="assigneeId"
          size="small"
        />
      </div>
      <p class="fb-assign-tip">创建后自动发布并把任务包指派给该标注员。</p>
    </a-modal>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { fmtDate } from '../utils/format'
import { DEMO_USERS } from '../utils/userContext'

const SOURCE = {
  USER: { name: '用户' },
  MODEL: { name: '模型' },
  RAG: { name: 'RAG' }
}

const SEVERITY = {
  LOW: { name: '低', color: 'default' },
  NORMAL: { name: '中', color: 'orange' },
  HIGH: { name: '高', color: 'red' }
}

const STATUS = {
  OPEN: { name: '待受理', color: 'red' },
  TRIAGED: { name: '已受理', color: 'orange' },
  FIXED: { name: '已修复', color: 'green' },
  CLOSED: { name: '已关闭', color: 'default' }
}

export default {
  name: 'FeedbackView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', status: undefined },
      statusOptions: [
        { code: 'OPEN', name: '待受理' },
        { code: 'TRIAGED', name: '已受理' },
        { code: 'FIXED', name: '已修复' },
        { code: 'CLOSED', name: '已关闭' }
      ],
      columns: [
        { title: '反馈', key: 'title', scopedSlots: { customRender: 'fbTitle' }, width: 280 },
        { title: '来源', dataIndex: 'source', scopedSlots: { customRender: 'source' }, width: 90 },
        { title: '严重程度', dataIndex: 'severity', scopedSlots: { customRender: 'severity' }, width: 100 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '提交时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 80 }
      ],
      detailVisible: false,
      current: null,
      assignVisible: false,
      assignSaving: false,
      assignUsers: DEMO_USERS,
      assignForm: { assigneeId: 'u_li', assigneeName: '李工' },
      workloads: [],
      workloadLoading: false,
      workloadColumns: [
        { title: '标注员', dataIndex: 'assigneeName', key: 'assigneeName' },
        { title: '待标注', dataIndex: 'claimed', width: 76 },
        { title: '待质检', dataIndex: 'submitted', width: 76 },
        { title: '已通过', dataIndex: 'approved', width: 76 },
        { title: '驳回', dataIndex: 'rejected', width: 68 },
        { title: '合计', dataIndex: 'total', width: 68 }
      ]
    }
  },
  created() {
    this.load()
  },
  methods: {
    fmtDate,
    sourceOf(code) {
      return SOURCE[code] || { name: code || '-' }
    },
    severityOf(code) {
      return SEVERITY[code] || { name: code || '-', color: 'default' }
    },
    statusOf(code) {
      return STATUS[code] || { name: code || '-', color: 'default' }
    },
    onPageChange(page) {
      this.pageNum = page
      this.load()
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    load() {
      this.loading = true
      annotationService
        .feedbackPage({
          keyword: this.filters.keyword,
          status: this.filters.status,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          this.rows = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    openDetail(record) {
      this.current = record
      this.detailVisible = true
      annotationService.feedbackDetail(record.id).then(res => {
        this.current = res.data
      })
    },
    doTriage(status) {
      if (!this.current) return
      annotationService.feedbackTriage(this.current.id, status).then(res => {
        this.$message.success('状态已更新')
        this.current = res.data
        this.load()
      })
    },
    doToTask(autoPublish) {
      if (!this.current) return
      annotationService.feedbackToTask(this.current.id, { autoPublish: !!autoPublish }).then(res => {
        const data = res.data || {}
        this.$message.success('补标任务已创建：' + (data.task ? data.task.taskCode : ''))
        this.current = data.feedback || this.current
        this.load()
      })
    },
    openAssign() {
      this.assignForm = { assigneeId: 'u_li', assigneeName: '李工' }
      this.assignVisible = true
      this.loadWorkload()
    },
    loadWorkload() {
      this.workloadLoading = true
      annotationService
        .taskWorkload()
        .then(res => {
          this.workloads = res.data || []
        })
        .finally(() => {
          this.workloadLoading = false
        })
    },
    onAssigneeChange(id) {
      const user = this.assignUsers.find(u => u.id === id)
      this.assignForm = { assigneeId: id, assigneeName: user ? user.name : id }
    },
    submitAssign() {
      if (!this.current) return
      this.assignSaving = true
      annotationService
        .feedbackToTask(this.current.id, {
          autoPublish: true,
          assigneeId: this.assignForm.assigneeId,
          assigneeName: this.assignForm.assigneeName
        })
        .then(res => {
          const data = res.data || {}
          const task = data.task || {}
          this.$message.success(`任务 ${task.taskCode || ''} 已创建并指派`)
          this.assignVisible = false
          this.current = data.feedback || this.current
          this.load()
        })
        .finally(() => {
          this.assignSaving = false
        })
    }
  }
}
</script>

<style scoped>
.fb-title {
  font-weight: 600;
  color: var(--an-ink);
}
.fb-sub {
  margin-top: 2px;
  font-size: 12px;
}
.fb-pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}
.fb-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.fb-detail-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--an-ink);
}
.fb-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.fb-grid > div {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.fb-grid span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.fb-grid b {
  display: block;
  margin-top: 4px;
  color: var(--an-ink);
}
.fb-content {
  max-height: 260px;
  margin: 0;
  padding: 12px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  background: #0f172a;
  color: #cbd5e1;
  border-radius: 8px;
}
.fb-actions {
  display: flex;
  gap: 8px;
}
.fb-assign-tip {
  margin: 0;
  color: var(--an-muted);
  font-size: 12px;
}
.fb-workload {
  margin-bottom: 12px;
}
.fb-workload-title {
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
}
</style>
