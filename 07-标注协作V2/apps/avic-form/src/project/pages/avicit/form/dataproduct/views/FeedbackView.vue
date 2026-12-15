<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>反馈中心</h2>
        <p>收集 Agent / ChatBI / RAG / 用户 badcase，分诊定根因、聚类，并转补标任务。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
        <a-button icon="apartment" @click="clusterVisible = true">聚类管理</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">登记反馈</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-input
          v-model="filters.keyword"
          placeholder="搜索标题/内容"
          allow-clear
          style="width: 220px"
          @pressEnter="reload"
        />
        <a-select v-model="filters.sourceType" placeholder="来源" allow-clear style="width: 120px">
          <a-select-option value="AGENT">Agent</a-select-option>
          <a-select-option value="CHATBI">ChatBI</a-select-option>
          <a-select-option value="RAG">RAG</a-select-option>
          <a-select-option value="USER">用户</a-select-option>
        </a-select>
        <a-select v-model="filters.severity" placeholder="严重程度" allow-clear style="width: 120px">
          <a-select-option value="HIGH">高</a-select-option>
          <a-select-option value="NORMAL">中</a-select-option>
          <a-select-option value="LOW">低</a-select-option>
        </a-select>
        <a-select v-model="filters.status" placeholder="状态" allow-clear style="width: 120px">
          <a-select-option v-for="(v, k) in statusMap" :key="k" :value="k">{{ v.text }}</a-select-option>
        </a-select>
        <a-button type="primary" @click="reload">查询</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </div>

      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="onTableChange"
      >
        <template slot="severity" slot-scope="text">
          <span class="dp-status" :class="text === 'HIGH' ? 'is-danger' : text === 'NORMAL' ? 'is-warning' : 'is-neutral'">
            {{ text === 'HIGH' ? '高' : text === 'NORMAL' ? '中' : '低' }}
          </span>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="statusTone(text)">{{ statusText(text) }}</span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
          <a-divider type="vertical" />
          <a v-if="record.status === 'OPEN'" @click="openTriage(record)">分诊</a>
          <a v-else-if="record.status === 'TRIAGED'" @click="fix(record)">修复</a>
          <a-popconfirm
            v-else-if="record.status !== 'CLOSED'"
            title="确认关闭该反馈？"
            @confirm="close(record)"
          >
            <a class="dp-danger">关闭</a>
          </a-popconfirm>
          <span v-else class="dp-muted">已关闭</span>
        </template>
      </a-table>
    </a-card>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      title="登记反馈"
      :confirm-loading="creating"
      ok-text="登记"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="标题" required>
          <a-input v-model="form.title" placeholder="如：设备铭牌识别漏检" />
        </a-form-item>
        <a-form-item label="反馈内容">
          <a-textarea v-model="form.content" :rows="4" placeholder="问题现象、期望结果、复现输入" />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="来源">
              <a-select v-model="form.sourceType">
                <a-select-option value="USER">用户</a-select-option>
                <a-select-option value="AGENT">Agent</a-select-option>
                <a-select-option value="CHATBI">ChatBI</a-select-option>
                <a-select-option value="RAG">RAG</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="严重程度">
              <a-select v-model="form.severity">
                <a-select-option value="HIGH">高</a-select-option>
                <a-select-option value="NORMAL">中</a-select-option>
                <a-select-option value="LOW">低</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="来源引用">
          <a-input v-model="form.sourceRef" placeholder="会话 ID / 请求 ID / 页面链接" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-drawer :visible="detailVisible" :width="720" title="反馈详情" wrap-class-name="dp-ui" @close="detailVisible = false">
      <div v-if="detail && detail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ detail.title }}</div>
            <div class="dp-detail-meta">
              <a-tag>{{ detail.sourceType }}</a-tag>
              <span class="dp-status" :class="detail.severity === 'HIGH' ? 'is-danger' : detail.severity === 'NORMAL' ? 'is-warning' : 'is-neutral'">
                {{ detail.severity }}
              </span>
              <span class="dp-status" :class="statusTone(detail.status)">{{ statusText(detail.status) }}</span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <b>{{ detail.clusterTitle || '未聚类' }}</b>
            <span>聚类</span>
          </div>
        </div>

        <div class="dp-section-head"><span>内容</span></div>
        <pre class="dp-pre">{{ detail.content || '（无内容）' }}</pre>

        <div class="dp-section-head dp-mt"><span>分诊</span></div>
        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="根因">
                <a-select v-model="triage.rootCause" allow-clear placeholder="选择或输入根因">
                  <a-select-option value="LABEL_ERROR">标注错误</a-select-option>
                  <a-select-option value="DATA_GAP">数据缺失</a-select-option>
                  <a-select-option value="MODEL">模型能力</a-select-option>
                  <a-select-option value="PROMPT">Prompt</a-select-option>
                  <a-select-option value="RAG">知识检索</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="聚类">
                <a-select v-model="triage.clusterId" allow-clear placeholder="选择已有聚类">
                  <a-select-option v-for="c in clusters" :key="c.id" :value="c.id">
                    {{ c.title }}（{{ c.clusterSize }}）
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item label="转补标任务 ID">
            <a-input-number v-model="triage.linkedTaskId" :min="1" style="width: 100%" placeholder="留空则不转任务" />
          </a-form-item>
          <a-form-item label="备注">
            <a-textarea v-model="triage.remark" :rows="2" placeholder="分诊结论" />
          </a-form-item>
        </a-form>
        <div class="dp-actions">
          <a-button type="primary" @click="submitTriage">提交分诊</a-button>
          <a-button v-if="detail.status === 'TRIAGED'" @click="fix(detail)">标记修复</a-button>
          <a-button v-if="detail.status !== 'CLOSED'" @click="close(detail)">关闭反馈</a-button>
        </div>
      </div>
    </a-drawer>

    <a-modal v-model="clusterVisible" title="反馈聚类" wrap-class-name="dp-ui" :footer="null" width="640px">
      <div class="dp-filters">
        <a-input v-model="clusterForm.title" placeholder="聚类标题，如：铭牌小目标漏检" style="width: 260px" />
        <a-select v-model="clusterForm.rootCause" placeholder="根因" allow-clear style="width: 140px">
          <a-select-option value="LABEL_ERROR">标注错误</a-select-option>
          <a-select-option value="DATA_GAP">数据缺失</a-select-option>
          <a-select-option value="MODEL">模型能力</a-select-option>
          <a-select-option value="PROMPT">Prompt</a-select-option>
          <a-select-option value="RAG">知识检索</a-select-option>
        </a-select>
        <a-button type="primary" size="small" @click="createCluster">新建</a-button>
      </div>
      <a-table
        :columns="clusterColumns"
        :data-source="clusters"
        row-key="id"
        size="small"
        :pagination="false"
      >
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="statusTone(text)">{{ statusText(text) }}</span>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

const STATUS = {
  OPEN: { text: '待分诊', badge: 'warning' },
  TRIAGED: { text: '已分诊', badge: 'processing' },
  FIXED: { text: '已修复', badge: 'success' },
  CLOSED: { text: '已关闭', badge: 'default' }
}

export default {
  name: 'DpFeedbackView',
  data() {
    return {
      statusMap: STATUS,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      filters: { keyword: '', status: undefined, sourceType: undefined, severity: undefined },
      columns: [
        { title: '标题', dataIndex: 'title', width: 240 },
        { title: '来源', dataIndex: 'sourceType', width: 100 },
        { title: '严重', dataIndex: 'severity', width: 80, scopedSlots: { customRender: 'severity' } },
        { title: '根因', dataIndex: 'rootCause', width: 120 },
        { title: '聚类', dataIndex: 'clusterTitle', width: 160 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '时间', dataIndex: 'createTime', width: 160 },
        { title: '操作', width: 120, scopedSlots: { customRender: 'actions' } }
      ],
      createVisible: false,
      creating: false,
      form: { title: '', content: '', sourceType: 'USER', severity: 'NORMAL', sourceRef: '' },
      detailVisible: false,
      detail: {},
      triage: { rootCause: undefined, clusterId: undefined, linkedTaskId: undefined, remark: '' },
      clusters: [],
      clusterVisible: false,
      clusterForm: { title: '', rootCause: undefined },
      clusterColumns: [
        { title: '编码', dataIndex: 'clusterCode', width: 170 },
        { title: '标题', dataIndex: 'title' },
        { title: '根因', dataIndex: 'rootCause', width: 110 },
        { title: '数量', dataIndex: 'clusterSize', width: 70 },
        { title: '状态', dataIndex: 'status', width: 80, scopedSlots: { customRender: 'status' } }
      ]
    }
  },
  computed: {
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条反馈`
      }
    }
  },
  mounted() {
    this.load()
    this.loadClusters()
  },
  methods: {
    load() {
      this.loading = true
      dpService
        .feedbackPage({
          keyword: this.filters.keyword || undefined,
          status: this.filters.status || undefined,
          sourceType: this.filters.sourceType || undefined,
          severity: this.filters.severity || undefined,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          const data = res.data || {}
          this.rows = data.items || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    resetFilters() {
      this.filters = { keyword: '', status: undefined, sourceType: undefined, severity: undefined }
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    loadClusters() {
      dpService.feedbackClusters().then(res => {
        this.clusters = res.data || []
      })
    },
    openCreate() {
      this.form = { title: '', content: '', sourceType: 'USER', severity: 'NORMAL', sourceRef: '' }
      this.createVisible = true
    },
    submitCreate() {
      if (!this.form.title) {
        this.$message.warning('请填写反馈标题')
        return
      }
      this.creating = true
      dpService
        .feedbackCreate(this.form)
        .then(() => {
          this.createVisible = false
          this.$message.success('反馈已登记')
          this.load()
        })
        .finally(() => {
          this.creating = false
        })
    },
    openDetail(record) {
      this.detail = record
      this.triage = {
        rootCause: record.rootCause || undefined,
        clusterId: record.clusterId || undefined,
        linkedTaskId: record.linkedTaskId || undefined,
        remark: ''
      }
      this.detailVisible = true
      dpService.feedbackDetail(record.id).then(res => {
        this.detail = res.data || record
      })
    },
    openTriage(record) {
      this.openDetail(record)
    },
    submitTriage() {
      if (!this.triage.rootCause) {
        this.$message.warning('请选择根因')
        return
      }
      dpService.feedbackTriage(this.detail.id, this.triage).then(res => {
        this.detail = res.data || this.detail
        this.$message.success('已分诊')
        this.load()
        this.loadClusters()
      })
    },
    fix(record) {
      dpService.feedbackFix(record.id).then(() => {
        this.$message.success('已标记修复')
        this.load()
        if (this.detailVisible) this.detailVisible = false
      })
    },
    close(record) {
      dpService.feedbackClose(record.id).then(() => {
        this.$message.success('已关闭')
        this.load()
        if (this.detailVisible) this.detailVisible = false
      })
    },
    createCluster() {
      if (!this.clusterForm.title) {
        this.$message.warning('请填写聚类标题')
        return
      }
      dpService.feedbackClusterCreate(this.clusterForm).then(() => {
        this.$message.success('聚类已创建')
        this.clusterForm = { title: '', rootCause: undefined }
        this.loadClusters()
      })
    },
    statusText(code) {
      return STATUS[code] ? STATUS[code].text : (code || '-')
    },
    statusTone(code) {
      const tones = { OPEN: 'is-warning', TRIAGED: 'is-info', FIXED: 'is-success', CLOSED: 'is-neutral' }
      return tones[code] || 'is-neutral'
    }
  }
}
</script>

<style scoped>
.dp-page {
  padding: 2px;
}
.dp-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}
.dp-page-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #17212b;
}
.dp-page-head p {
  margin: 6px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-page-actions {
  display: flex;
  gap: 8px;
}
.dp-card {
  background: #ffffff;
  border: 1px solid #dce3e9;
  border-radius: 12px;
}
.dp-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}
.dp-detail-head {
  display: flex;
  justify-content: space-between;
  padding: 4px 0 16px;
  border-bottom: 1px solid #dce3e9;
  margin-bottom: 12px;
}
.dp-detail-title {
  font-size: 20px;
  font-weight: 600;
  color: #17212b;
}
.dp-detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 12px;
  color: #5c6875;
}
.dp-detail-stats {
  text-align: right;
}
.dp-detail-stats b {
  display: block;
  font-size: 15px;
  color: #0b6b5d;
}
.dp-detail-stats span {
  font-size: 11px;
  color: #5c6875;
}
.dp-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
}
.dp-mt {
  margin-top: 18px;
}
.dp-pre {
  margin: 0;
  padding: 10px;
  max-height: 200px;
  overflow: auto;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 8px;
  font-size: 12px;
  color: #17212b;
  white-space: pre-wrap;
}
.dp-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
.dp-muted {
  color: #5c6875;
}
.dp-danger {
  color: #c2410c;
}
</style>
