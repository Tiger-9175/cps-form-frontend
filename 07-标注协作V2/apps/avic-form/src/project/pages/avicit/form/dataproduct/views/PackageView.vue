<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>{{ isKb ? '知识包' : '训练包' }}</h2>
        <p>{{ isKb ? '从已发布的 KNOWLEDGE 发布物生成知识包，记录 chunk 数与清单。' : '从已发布的 TRAINING 发布物生成 SFT/DPO/QA 训练包，估算 token。' }}</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="load">刷新</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">生成{{ isKb ? '知识包' : '训练包' }}</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-input
          v-model="keyword"
          :placeholder="isKb ? '搜索知识包编码/发布物' : '搜索训练包编码/发布物'"
          allow-clear
          style="width: 240px"
          @pressEnter="reload"
        />
        <a-button type="primary" @click="reload">查询</a-button>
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
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="text === 'READY' || text === 'SYNCED' ? 'is-success' : text === 'FAILED' ? 'is-danger' : 'is-neutral'">{{ statusText(text) }}</span>
        </template>
        <template slot="manifest" slot-scope="text">
          <span class="dp-mono dp-muted">{{ shortText(text) }}</span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openSync(record)">同步</a>
          <a-divider type="vertical" />
          <a @click="openLogs(record)">记录</a>
        </template>
      </a-table>
    </a-card>

    <a-modal v-model="syncVisible" title="同步知识包" wrap-class-name="dp-ui" :confirm-loading="syncing" ok-text="同步" @ok="submitSync">
      <a-form layout="vertical">
        <a-form-item label="同步目标">
          <a-select v-model="syncForm.targetType">
            <a-select-option value="VECTOR">向量库（VECTOR）</a-select-option>
            <a-select-option value="RAGFLOW">RAGFlow</a-select-option>
            <a-select-option value="DIFY">Dify</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="目标引用">
          <a-input v-model="syncForm.targetRef" placeholder="知识库 ID / 数据集 ID / 端点" />
        </a-form-item>
        <p class="dp-hint">当前为登记式同步（B4）；对接向量库后替换为真实推送。</p>
      </a-form>
    </a-modal>

    <a-modal v-model="logVisible" title="同步记录" wrap-class-name="dp-ui" :footer="null" width="680px">
      <a-table :columns="logColumns" :data-source="syncLogs" row-key="id" size="small" :pagination="false" />
    </a-modal>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      :title="isKb ? '生成知识包' : '生成训练包'"
      :confirm-loading="creating"
      ok-text="生成"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-form-item :label="isKb ? 'KNOWLEDGE 发布物' : 'TRAINING 发布物'" required>
          <a-select v-model="form.releaseId" show-search option-filter-prop="children">
            <a-select-option v-for="rel in releases" :key="rel.id" :value="rel.id">
              {{ rel.releaseName }}（{{ rel.itemCount }} 条 / {{ rel.status }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="!isKb" label="训练格式">
          <a-select v-model="form.format">
            <a-select-option value="SFT">SFT</a-select-option>
            <a-select-option value="DPO">DPO</a-select-option>
            <a-select-option value="QA">QA</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="包编码">
          <a-input v-model="form.packageCode" placeholder="留空自动生成" />
        </a-form-item>
        <p class="dp-hint">只允许选择已发布（PUBLISHED）的{{ isKb ? '知识' : '训练' }}发布物。</p>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

export default {
  name: 'DpPackageView',
  props: {
    mode: { type: String, default: 'kb' }
  },
  data() {
    return {
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      keyword: '',
      createVisible: false,
      creating: false,
      form: { releaseId: undefined, packageCode: '', format: 'SFT' },
      releases: [],
      syncVisible: false,
      syncing: false,
      syncForm: { targetType: 'VECTOR', targetRef: '' },
      currentPkg: {},
      logVisible: false,
      syncLogs: [],
      logColumns: [
        { title: '目标', dataIndex: 'targetType', width: 100 },
        { title: '引用', dataIndex: 'targetRef', width: 160 },
        { title: '状态', dataIndex: 'syncStatus', width: 100 },
        { title: '信息', dataIndex: 'message' },
        { title: '时间', dataIndex: 'createTime', width: 170 }
      ]
    }
  },
  computed: {
    isKb() {
      return this.mode !== 'training'
    },
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个${this.isKb ? '知识包' : '训练包'}`
      }
    },
    columns() {
      if (this.isKb) {
        return [
          { title: '编码', dataIndex: 'packageCode', width: 180 },
          { title: '发布物', dataIndex: 'releaseName', width: 200 },
          { title: 'Chunk 数', dataIndex: 'chunkCount', width: 100 },
          { title: '清单', dataIndex: 'manifestJson', scopedSlots: { customRender: 'manifest' } },
          { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
          { title: '操作', width: 120, scopedSlots: { customRender: 'actions' } }
        ]
      }
      return [
        { title: '编码', dataIndex: 'packageCode', width: 180 },
        { title: '发布物', dataIndex: 'releaseName', width: 200 },
        { title: '格式', dataIndex: 'format', width: 80 },
        { title: '样本数', dataIndex: 'sampleCount', width: 90 },
        { title: 'Token 估算', dataIndex: 'tokenEstimate', width: 120 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } }
      ]
    }
  },
  watch: {
    mode() {
      this.reload()
      this.loadReleases()
    }
  },
  mounted() {
    this.load()
    this.loadReleases()
  },
  methods: {
    load() {
      this.loading = true
      const params = {
        keyword: this.keyword || undefined,
        pageNum: this.pageNum,
        pageSize: this.pageSize
      }
      const request = this.isKb
        ? dpService.kbPackagePage(params)
        : dpService.trainingPackagePage(params)
      request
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
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    loadReleases() {
      dpService
        .releasePage({
          pageNum: 1,
          pageSize: 100,
          releaseType: this.isKb ? 'KNOWLEDGE' : 'TRAINING',
          status: 'PUBLISHED'
        })
        .then(res => {
          this.releases = (res.data && res.data.items) || []
        })
    },
    openCreate() {
      this.form = { releaseId: undefined, packageCode: '', format: 'SFT' }
      this.createVisible = true
    },
    submitCreate() {
      if (!this.form.releaseId) {
        this.$message.warning('请选择已发布的发布物')
        return
      }
      this.creating = true
      const request = this.isKb
        ? dpService.kbPackageCreate(this.form)
        : dpService.trainingPackageCreate(this.form)
      request
        .then(() => {
          this.createVisible = false
          this.$message.success('已生成')
          this.load()
        })
        .finally(() => {
          this.creating = false
        })
    },
    statusText(status) {
      return { DRAFT: '草稿', READY: '就绪', SYNCED: '已同步', FAILED: '失败' }[status] || status
    },
    openSync(record) {
      this.currentPkg = record
      this.syncForm = { targetType: 'VECTOR', targetRef: '' }
      this.syncVisible = true
    },
    submitSync() {
      this.syncing = true
      dpService
        .kbSync(this.currentPkg.id, this.syncForm)
        .then(() => {
          this.syncVisible = false
          this.$message.success('同步任务已登记')
          this.load()
        })
        .finally(() => {
          this.syncing = false
        })
    },
    openLogs(record) {
      dpService.kbSyncs(record.id).then(res => {
        this.syncLogs = res.data || []
        this.logVisible = true
      })
    },
    shortText(value) {
      if (!value) return '-'
      return value.length > 60 ? value.slice(0, 60) + '…' : value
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
.dp-hint {
  margin: 0;
  font-size: 12px;
  color: #5c6875;
}
.dp-muted {
  color: #5c6875;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
</style>
