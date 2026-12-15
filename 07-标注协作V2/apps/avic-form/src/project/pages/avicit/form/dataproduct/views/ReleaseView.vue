<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>发布物</h2>
        <p>以任务中质检通过/已验收的提交构建发布物；发布后可按 JSONL 导出给下游消费。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="load">刷新</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">构建发布物</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-input
          v-model="filters.keyword"
          placeholder="搜索发布物名称/编码"
          allow-clear
          style="width: 220px"
          @pressEnter="reload"
        />
        <a-select v-model="filters.releaseType" placeholder="类型" allow-clear style="width: 130px">
          <a-select-option value="TRAINING">训练</a-select-option>
          <a-select-option value="KNOWLEDGE">知识</a-select-option>
          <a-select-option value="EVAL">评测</a-select-option>
        </a-select>
        <a-select v-model="filters.status" placeholder="状态" allow-clear style="width: 130px">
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
        <template slot="type" slot-scope="text">
          <a-tag :color="typeColor(text)">{{ typeName(text) }}</a-tag>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="statusTone(text)">{{ statusText(text) }}</span>
        </template>
        <template slot="hash" slot-scope="text">
          <span class="dp-mono dp-muted">{{ shortHash(text) }}</span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
          <a-divider type="vertical" />
          <a v-if="record.status === 'BUILT' || record.status === 'DRAFT'" @click="publish(record)">发布</a>
          <a-popconfirm
            v-else-if="record.status === 'PUBLISHED'"
            title="废弃后下游不能再消费，确认废弃？"
            @confirm="deprecate(record)"
          >
            <a class="dp-danger">废弃</a>
          </a-popconfirm>
          <span v-else class="dp-muted">已废弃</span>
        </template>
      </a-table>
    </a-card>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      title="构建发布物"
      :confirm-loading="creating"
      ok-text="构建"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="发布物名称" required>
          <a-input v-model="form.releaseName" placeholder="如：缺陷检测训练集-2026Q1" />
        </a-form-item>
        <a-form-item label="发布物类型" required>
          <a-select v-model="form.releaseType">
            <a-select-option value="TRAINING">训练集（TRAINING）</a-select-option>
            <a-select-option value="KNOWLEDGE">知识包（KNOWLEDGE）</a-select-option>
            <a-select-option value="EVAL">评测集（EVAL）</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="来源任务" required>
          <a-select v-model="form.taskId" show-search option-filter-prop="children">
            <a-select-option v-for="task in tasks" :key="task.id" :value="task.id">
              {{ task.taskName }}（{{ task.claimedItems }}/{{ task.totalItems }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="切分比例（JSON，留空不切分）">
          <a-input v-model="form.splitJson" placeholder='{"TRAIN":0.8,"VAL":0.1,"TEST":0.1}' />
        </a-form-item>
        <p class="dp-hint">只纳入已质检通过或已验收、且有提交记录的工作项。</p>
      </a-form>
    </a-modal>

    <a-drawer :visible="detailVisible" :width="980" title="发布物详情" wrap-class-name="dp-ui" @close="detailVisible = false">
      <div v-if="detail && detail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ detail.releaseName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ detail.releaseCode }}</span>
              <a-tag :color="typeColor(detail.releaseType)">{{ typeName(detail.releaseType) }}</a-tag>
              <span class="dp-status" :class="statusTone(detail.status)">{{ statusText(detail.status) }}</span>
              <span>{{ detail.datasetName }}</span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <b>{{ detail.itemCount }}</b>
            <span>条目数</span>
          </div>
        </div>

        <div class="dp-section-head">
          <span>条目</span>
          <span class="dp-section-actions">
            <a-select v-model="split" placeholder="切分" allow-clear size="small" style="width: 110px" @change="loadItems">
              <a-select-option value="TRAIN">TRAIN</a-select-option>
              <a-select-option value="VAL">VAL</a-select-option>
              <a-select-option value="TEST">TEST</a-select-option>
            </a-select>
            <a-button size="small" :disabled="detail.status !== 'PUBLISHED'" :loading="exporting" @click="doExport">导出 JSONL</a-button>
          </span>
        </div>

        <a-table
          :columns="itemColumns"
          :data-source="items"
          :loading="itemsLoading"
          :pagination="itemPagination"
          row-key="id"
          size="small"
          @change="onItemTableChange"
        >
          <template slot="sample" slot-scope="text, record">
            <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
            <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
          </template>
          <template slot="result" slot-scope="text">
            <span class="dp-mono dp-content-cell">{{ text || '-' }}</span>
          </template>
          <template slot="split" slot-scope="text">
            <a-tag v-if="text">{{ text }}</a-tag>
            <span v-else class="dp-muted">-</span>
          </template>
        </a-table>

        <div class="dp-section-head dp-mt"><span>导出记录</span></div>
        <a-table :columns="exportColumns" :data-source="exports" row-key="id" size="small" :pagination="false">
          <template slot="file" slot-scope="text">
            <a v-if="text" :href="text" target="_blank" rel="noopener">下载文件</a>
            <span v-else class="dp-muted">-</span>
          </template>
        </a-table>
      </div>
    </a-drawer>
  </div>
</template>

<script>
import dpService from '../data/dpService'

const RELEASE_STATUS = {
  DRAFT: { text: '草稿', badge: 'warning' },
  BUILT: { text: '已构建', badge: 'processing' },
  PUBLISHED: { text: '已发布', badge: 'success' },
  DEPRECATED: { text: '已废弃', badge: 'default' }
}

export default {
  name: 'DpReleaseView',
  data() {
    return {
      statusMap: RELEASE_STATUS,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      filters: { keyword: '', releaseType: undefined, status: undefined },
      columns: [
        { title: '编码', dataIndex: 'releaseCode', width: 170 },
        { title: '名称', dataIndex: 'releaseName', width: 200 },
        { title: '类型', dataIndex: 'releaseType', width: 90, scopedSlots: { customRender: 'type' } },
        { title: '数据集', dataIndex: 'datasetName', width: 140 },
        { title: '条目', dataIndex: 'itemCount', width: 70 },
        { title: 'Hash', dataIndex: 'contentHash', width: 130, scopedSlots: { customRender: 'hash' } },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 120, scopedSlots: { customRender: 'actions' } }
      ],
      createVisible: false,
      creating: false,
      form: this.emptyForm(),
      tasks: [],

      detailVisible: false,
      detail: {},
      split: undefined,
      items: [],
      itemTotal: 0,
      itemPageNum: 1,
      itemPageSize: 10,
      itemsLoading: false,
      exporting: false,
      exports: [],
      itemColumns: [
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', dataIndex: 'itemKey', width: 150 },
        { title: '内容/文件', scopedSlots: { customRender: 'sample' } },
        { title: '标注结果', dataIndex: 'resultJson', scopedSlots: { customRender: 'result' } },
        { title: '切分', dataIndex: 'split', width: 80, scopedSlots: { customRender: 'split' } }
      ],
      exportColumns: [
        { title: '格式', dataIndex: 'format', width: 80 },
        { title: '样本数', dataIndex: 'sampleCount', width: 90 },
        { title: 'Token 估算', dataIndex: 'tokenEstimate', width: 110 },
        { title: '文件', dataIndex: 'filePath', scopedSlots: { customRender: 'file' } },
        { title: '时间', dataIndex: 'createTime', width: 160 }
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
        showTotal: total => `共 ${total} 个发布物`
      }
    },
    itemPagination() {
      return {
        current: this.itemPageNum,
        pageSize: this.itemPageSize,
        total: this.itemTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条`
      }
    }
  },
  mounted() {
    this.load()
    this.loadTasks()
  },
  methods: {
    emptyForm() {
      return { releaseName: '', releaseType: 'TRAINING', taskId: undefined, splitJson: '{"TRAIN":0.8,"VAL":0.1,"TEST":0.1}' }
    },
    load() {
      this.loading = true
      dpService
        .releasePage({
          keyword: this.filters.keyword || undefined,
          releaseType: this.filters.releaseType || undefined,
          status: this.filters.status || undefined,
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
      this.filters = { keyword: '', releaseType: undefined, status: undefined }
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    loadTasks() {
      dpService.taskPage({ pageNum: 1, pageSize: 100 }).then(res => {
        this.tasks = (res.data && res.data.items) || []
      })
    },
    openCreate() {
      this.form = this.emptyForm()
      this.createVisible = true
    },
    submitCreate() {
      if (!this.form.releaseName) {
        this.$message.warning('请填写发布物名称')
        return
      }
      if (!this.form.taskId) {
        this.$message.warning('请选择来源任务')
        return
      }
      this.creating = true
      dpService
        .releaseCreate(this.form)
        .then(() => {
          this.createVisible = false
          this.$message.success('发布物已构建')
          this.load()
        })
        .finally(() => {
          this.creating = false
        })
    },
    publish(record) {
      dpService.releasePublish(record.id).then(() => {
        this.$message.success('发布物已发布')
        this.load()
      })
    },
    deprecate(record) {
      dpService.releaseDeprecate(record.id).then(() => {
        this.$message.success('发布物已废弃')
        this.load()
      })
    },
    openDetail(record) {
      this.detail = record
      this.split = undefined
      this.itemPageNum = 1
      this.items = []
      this.exports = []
      this.detailVisible = true
      dpService.releaseDetail(record.id).then(res => {
        this.detail = res.data || record
      })
      this.loadItems()
      this.loadExports()
    },
    loadItems() {
      if (!this.detail.id) return
      this.itemsLoading = true
      dpService
        .releaseItems(this.detail.id, {
          split: this.split || undefined,
          pageNum: this.itemPageNum,
          pageSize: this.itemPageSize
        })
        .then(res => {
          const data = res.data || {}
          this.items = data.items || []
          this.itemTotal = data.total || 0
        })
        .finally(() => {
          this.itemsLoading = false
        })
    },
    onItemTableChange(pagination) {
      this.itemPageNum = pagination.current
      this.itemPageSize = pagination.pageSize
      this.loadItems()
    },
    loadExports() {
      if (!this.detail.id) return
      dpService.releaseExports(this.detail.id).then(res => {
        this.exports = res.data || []
      })
    },
    doExport() {
      this.exporting = true
      dpService
        .releaseExport(this.detail.id, 'JSONL')
        .then(res => {
          this.$message.success('导出完成：' + ((res.data && res.data.sampleCount) || 0) + ' 条')
          this.loadExports()
        })
        .finally(() => {
          this.exporting = false
        })
    },
    statusText(code) {
      return RELEASE_STATUS[code] ? RELEASE_STATUS[code].text : (code || '-')
    },
    statusTone(code) {
      const tones = { DRAFT: 'is-warning', BUILT: 'is-info', PUBLISHED: 'is-success', DEPRECATED: 'is-neutral' }
      return tones[code] || 'is-neutral'
    },
    typeName(code) {
      return { TRAINING: '训练', KNOWLEDGE: '知识', EVAL: '评测' }[code] || code
    },
    typeColor(code) {
      return { TRAINING: 'geekblue', KNOWLEDGE: 'cyan', EVAL: 'purple' }[code] || 'blue'
    },
    shortHash(value) {
      if (!value) return '-'
      return value.length > 10 ? value.slice(0, 10) + '…' : value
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
  font-size: 20px;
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
  margin: 4px 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
}
.dp-section-actions {
  display: flex;
  gap: 8px;
}
.dp-mt {
  margin-top: 18px;
}
.dp-hint {
  margin: 0;
  font-size: 12px;
  color: #5c6875;
}
.dp-muted {
  color: #5c6875;
}
.dp-danger {
  color: #c2410c;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
.dp-content-cell {
  display: inline-block;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
