<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>数据集</h2>
        <p>管理数据集、版本与样本；版本冻结后即可用于发布物构建。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">新建数据集</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-input
          v-model="filters.keyword"
          placeholder="搜索数据集名称/编码"
          allow-clear
          style="width: 220px"
          @pressEnter="reload"
        />
        <a-select v-model="filters.dataType" placeholder="数据类型" allow-clear style="width: 130px">
          <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" placeholder="状态" allow-clear style="width: 120px">
          <a-select-option value="ENABLED">启用</a-select-option>
          <a-select-option value="DISABLED">停用</a-select-option>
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
        <template slot="dataType" slot-scope="text">
          <a-tag color="blue">{{ typeName(text) }}</a-tag>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="text === 'ENABLED' ? 'is-success' : 'is-neutral'">{{ text === 'ENABLED' ? '启用' : '停用' }}</span>
        </template>
        <template slot="version" slot-scope="text">
          <span :class="text ? 'dp-ok' : 'dp-muted'">{{ text ? '已生成' : '未生成' }}</span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
          <a-divider type="vertical" />
          <a-popconfirm title="停用后不能新建任务，确认停用？" @confirm="disable(record)">
            <a class="dp-danger">停用</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-card>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      title="新建数据集"
      :confirm-loading="creating"
      ok-text="创建"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="数据集名称" required>
          <a-input v-model="form.datasetName" placeholder="如：外场维修反馈单" />
        </a-form-item>
        <a-form-item label="数据集编码">
          <a-input v-model="form.datasetCode" placeholder="留空自动生成" />
        </a-form-item>
        <a-form-item label="数据类型" required>
          <a-select v-model="form.dataType">
            <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="业务类型">
          <a-input v-model="form.bizType" placeholder="如：MAINT / QUALITY / OTHER" />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="form.description" :rows="3" placeholder="数据来源、用途、边界" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-drawer
      wrap-class-name="dp-ui"
      :visible="detailVisible"
      :width="920"
      title="数据集详情"
      @close="closeDetail"
    >
      <div v-if="detail && detail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ detail.datasetName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ detail.datasetCode }}</span>
              <a-tag color="blue">{{ typeName(detail.dataType) }}</a-tag>
              <span class="dp-status" :class="detail.status === 'ENABLED' ? 'is-success' : 'is-neutral'">{{ detail.status === 'ENABLED' ? '启用' : '停用' }}</span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <div><b>{{ detail.currentVersionId ? '已生成' : '未生成' }}</b><span>当前版本</span></div>
          </div>
        </div>

        <a-tabs v-model="activeTab">
          <a-tab-pane key="versions" tab="版本">
            <div class="dp-section-head">
              <span>版本列表</span>
              <a-button type="primary" size="small" icon="plus" @click="createVersion">创建版本</a-button>
            </div>
            <a-table
              :columns="versionColumns"
              :data-source="versions"
              :loading="versionsLoading"
              row-key="id"
              size="small"
              :pagination="false"
            >
              <template slot="versionStatus" slot-scope="text">
                <span class="dp-status" :class="text === 'FROZEN' ? 'is-success' : 'is-warning'">{{ text === 'FROZEN' ? '已冻结' : '草稿' }}</span>
              </template>
              <template slot="hash" slot-scope="text">
                <span class="dp-mono dp-muted">{{ shortHash(text) }}</span>
              </template>
              <template slot="actions" slot-scope="text, record">
                <a @click="viewVersion(record)">查看样本</a>
                <a-divider type="vertical" />
                <a-popconfirm
                  v-if="record.status === 'DRAFT'"
                  title="冻结后版本不可变，确认冻结？"
                  @confirm="freezeVersion(record)"
                >
                  <a>冻结</a>
                </a-popconfirm>
                <span v-else class="dp-muted">已冻结</span>
              </template>
            </a-table>
          </a-tab-pane>

          <a-tab-pane key="items" tab="样本">
            <div class="dp-section-head">
              <span>
                当前样本
                <a-tag v-if="selectedVersion" color="green">版本 v{{ selectedVersion.versionNo }}</a-tag>
                <a v-if="selectedVersion" class="dp-link" @click="clearVersion">返回当前样本</a>
              </span>
              <span class="dp-section-actions">
                <a-button size="small" icon="reload" @click="loadItems">刷新</a-button>
                <a-button
                  v-if="detail.dataType === 'TEXT'"
                  size="small"
                  type="primary"
                  icon="edit"
                  @click="openText"
                >批量文本</a-button>
                <a-button
                  v-else
                  size="small"
                  type="primary"
                  icon="upload"
                  :loading="uploading"
                  @click="chooseFiles"
                >上传文件</a-button>
                <input
                  ref="fileInput"
                  type="file"
                  multiple
                  :accept="uploadAccept"
                  style="display: none"
                  @change="onFiles"
                />
              </span>
            </div>
            <div class="dp-upload-tip">
              <a-icon type="info-circle" /> {{ uploadHint }}
            </div>

            <a-table
              :columns="itemColumns"
              :data-source="items"
              :loading="itemsLoading"
              :pagination="itemPagination"
              row-key="itemId"
              size="small"
              @change="onItemTableChange"
            >
              <template slot="seqNo" slot-scope="text, record, index">
                <span>{{ text !== null && text !== undefined ? text : (itemPageNum - 1) * itemPageSize + index + 1 }}</span>
              </template>
              <template slot="content" slot-scope="text, record">
                <div v-if="record.content" class="dp-sample-cell">
                  <div class="dp-sample-text" :title="record.content" @click="openSample(record)">{{ record.content }}</div>
                  <div class="dp-sample-sub">
                    <a
                      v-if="record.fileUrl"
                      :href="record.fileUrl"
                      target="_blank"
                      rel="noopener"
                      class="dp-mono"
                    >{{ record.fileName || '查看文件' }}</a>
                    <span v-else-if="record.fileName" class="dp-mono dp-muted">{{ record.fileName }}</span>
                    <a class="dp-sample-more" @click="openSample(record)">查看全文</a>
                  </div>
                </div>
                <div v-else-if="record.fileUrl" class="dp-sample-cell">
                  <a
                    :href="record.fileUrl"
                    target="_blank"
                    rel="noopener"
                    class="dp-mono"
                  >{{ record.fileName || '查看文件' }}</a>
                  <div class="dp-sample-sub">
                    <span class="dp-muted">{{ record.mimeType || '文件' }}</span>
                    <a class="dp-sample-more" @click="openSample(record)">预览</a>
                  </div>
                </div>
                <span v-else-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
                <span v-else class="dp-content-cell">{{ text || '-' }}</span>
              </template>
              <template slot="hash" slot-scope="text">
                <span class="dp-mono dp-muted">{{ shortHash(text) }}</span>
              </template>
              <template slot="actions" slot-scope="text, record">
                <a-popconfirm title="删除后不可恢复，确认删除？" @confirm="deleteItem(record)">
                  <a class="dp-danger">删除</a>
                </a-popconfirm>
              </template>
            </a-table>
          </a-tab-pane>
        </a-tabs>
      </div>
    </a-drawer>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="textVisible"
      title="批量录入文本样本"
      :confirm-loading="addingText"
      ok-text="录入"
      @ok="submitText"
    >
      <p class="dp-muted">每行一条，空行忽略。</p>
      <a-textarea v-model="textContent" :rows="10" placeholder="第一行样本&#10;第二行样本" />
    </a-modal>

    <a-modal
      v-model="sampleVisible"
      wrap-class-name="dp-ui"
      :title="'样本详情' + (sampleDetail.itemKey ? ' · ' + sampleDetail.itemKey : '')"
      :footer="null"
      :width="760"
    >
      <div v-if="sampleDetail && (sampleDetail.itemKey || sampleDetail.itemId)" class="dp-sample-detail">
        <div class="dp-sample-meta">
          <span class="dp-mono">{{ sampleDetail.itemKey }}</span>
          <a-tag color="blue">{{ typeName(detail.dataType) }}</a-tag>
          <span v-if="sampleDetail.fileName" class="dp-mono dp-muted">{{ sampleDetail.fileName }}</span>
          <span v-if="sampleDetail.fileSize" class="dp-muted">{{ formatSize(sampleDetail.fileSize) }}</span>
          <span v-if="sampleDetail.width && sampleDetail.height" class="dp-muted">
            {{ sampleDetail.width }} × {{ sampleDetail.height }}
          </span>
        </div>
        <div v-if="sampleDetail.fileUrl && isImageSample(sampleDetail)" class="dp-sample-media">
          <img :src="sampleDetail.fileUrl" class="dp-sample-image" :alt="sampleDetail.itemKey || 'sample'" />
        </div>
        <div v-else-if="sampleDetail.fileUrl" class="dp-sample-media">
          <a :href="sampleDetail.fileUrl" target="_blank" rel="noopener">
            {{ sampleDetail.fileName || sampleDetail.fileUrl }}
          </a>
        </div>
        <pre v-if="sampleDetail.content" class="dp-sample-content">{{ sampleDetail.content }}</pre>
        <p v-else-if="!sampleDetail.fileUrl" class="dp-muted">暂无内容</p>
        <div v-if="sampleDetail.fileUrl" class="dp-sample-actions">
          <a :href="sampleDetail.fileUrl" target="_blank" rel="noopener">在新窗口打开原始文件</a>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

const DATA_TYPES = [
  { code: 'IMAGE', name: '图片' },
  { code: 'TEXT', name: '文本' },
  { code: 'AUDIO', name: '音频' },
  { code: 'VIDEO', name: '视频' },
  { code: 'DOC', name: '文档' }
]

export default {
  name: 'DpDatasetView',
  data() {
    return {
      dataTypes: DATA_TYPES,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      filters: { keyword: '', dataType: undefined, status: undefined },
      columns: [
        { title: '编码', dataIndex: 'datasetCode', width: 150 },
        { title: '名称', dataIndex: 'datasetName', width: 220 },
        { title: '类型', dataIndex: 'dataType', width: 90, scopedSlots: { customRender: 'dataType' } },
        { title: '状态', dataIndex: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '当前版本', dataIndex: 'currentVersionId', width: 100, scopedSlots: { customRender: 'version' } },
        { title: '创建人', dataIndex: 'ownerName', width: 100 },
        { title: '操作', width: 130, scopedSlots: { customRender: 'actions' } }
      ],
      createVisible: false,
      creating: false,
      form: { datasetCode: '', datasetName: '', dataType: 'IMAGE', bizType: '', description: '' },
      detailVisible: false,
      detail: {},
      activeTab: 'versions',
      versions: [],
      versionsLoading: false,
      versionColumns: [
        { title: '版本', dataIndex: 'versionNo', width: 70 },
        { title: '名称', dataIndex: 'versionName', width: 180 },
        { title: '状态', dataIndex: 'status', width: 90, scopedSlots: { customRender: 'versionStatus' } },
        { title: '样本数', dataIndex: 'itemCount', width: 80 },
        { title: 'Hash', dataIndex: 'contentHash', width: 150, scopedSlots: { customRender: 'hash' } },
        { title: '操作', width: 150, scopedSlots: { customRender: 'actions' } }
      ],
      selectedVersion: null,
      items: [],
      itemTotal: 0,
      itemPageNum: 1,
      itemPageSize: 10,
      itemsLoading: false,
      uploading: false,
      itemColumns: [
        { title: '序号', dataIndex: 'itemNo', width: 70, scopedSlots: { customRender: 'seqNo' } },
        { title: '样本键', dataIndex: 'itemKey', width: 160 },
        { title: '内容/文件', dataIndex: 'content', scopedSlots: { customRender: 'content' } },
        { title: 'Hash', dataIndex: 'contentHash', width: 140, scopedSlots: { customRender: 'hash' } },
        { title: '操作', width: 80, scopedSlots: { customRender: 'actions' } }
      ],
      textVisible: false,
      textContent: '',
      addingText: false,
      sampleVisible: false,
      sampleDetail: {}
    }
  },
  computed: {
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个数据集`
      }
    },
    itemPagination() {
      return {
        current: this.itemPageNum,
        pageSize: this.itemPageSize,
        total: this.itemTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条样本`
      }
    },
    uploadAccept() {
      const type = this.detail && this.detail.dataType
      if (type === 'IMAGE') return '.jpg,.jpeg,.png,.webp,.bmp,.tif,.tiff,.svg,image/*'
      if (type === 'AUDIO') return '.mp3,.wav,.m4a,.ogg,audio/*'
      if (type === 'VIDEO') return '.mp4,.webm,.mov,video/*'
      if (type === 'DOC') return '.pdf,.xls,.xlsx,.doc,.docx,.txt,.md,.csv,application/pdf'
      return ''
    },
    uploadHint() {
      const type = this.detail && this.detail.dataType
      if (type === 'IMAGE') return '图片数据集支持上传 JPG/JPEG/PNG/WEBP/BMP/TIF/TIFF/SVG 格式文件，可批量选择。'
      if (type === 'AUDIO') return '音频数据集支持上传 MP3/WAV/M4A/OGG 格式文件，可批量选择。'
      if (type === 'VIDEO') return '视频数据集支持上传 MP4/WEBM/MOV 格式文件，可批量选择。'
      if (type === 'DOC') return '文档数据集支持上传 PDF/XLS/XLSX/DOC/DOCX/TXT/MD/CSV 格式文件，可批量选择。'
      if (type === 'TEXT') return '文本数据集请点击「批量文本」逐行录入，每行一条文本样本（不支持直接上传文件）。'
      return ''
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    reload() {
      this.loading = true
      dpService
        .datasetPage({
          keyword: this.filters.keyword || undefined,
          dataType: this.filters.dataType || undefined,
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
    resetFilters() {
      this.filters = { keyword: '', dataType: undefined, status: undefined }
      this.pageNum = 1
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.reload()
    },
    openCreate() {
      this.form = { datasetCode: '', datasetName: '', dataType: 'IMAGE', bizType: '', description: '' }
      this.createVisible = true
    },
    submitCreate() {
      if (!this.form.datasetName) {
        this.$message.warning('请填写数据集名称')
        return
      }
      this.creating = true
      dpService
        .datasetCreate(this.form)
        .then(() => {
          this.createVisible = false
          this.$message.success('数据集已创建')
          this.reload()
        })
        .finally(() => {
          this.creating = false
        })
    },
    disable(record) {
      dpService.datasetDisable(record.id).then(() => {
        this.$message.success('数据集已停用')
        this.reload()
      })
    },
    openDetail(record) {
      this.detail = record
      this.detailVisible = true
      this.activeTab = 'versions'
      this.selectedVersion = null
      this.versions = []
      this.items = []
      this.loadVersions()
      this.loadItems()
    },
    closeDetail() {
      this.detailVisible = false
      this.activeTab = 'versions'
      this.selectedVersion = null
    },
    loadVersions() {
      if (!this.detail.id) return
      this.versionsLoading = true
      dpService
        .datasetVersions(this.detail.id)
        .then(res => {
          this.versions = res.data || []
        })
        .finally(() => {
          this.versionsLoading = false
        })
    },
    createVersion() {
      dpService.datasetVersionCreate(this.detail.id, {}).then(res => {
        this.$message.success('版本已创建：v' + (res.data && res.data.versionNo))
        this.detail.currentVersionId = res.data ? res.data.id : this.detail.currentVersionId
        this.loadVersions()
        this.loadItems()
      })
    },
    freezeVersion(version) {
      dpService.datasetVersionFreeze(this.detail.id, version.id).then(() => {
        this.$message.success('版本已冻结')
        this.loadVersions()
      })
    },
    viewVersion(version) {
      this.selectedVersion = version
      this.activeTab = 'items'
      this.itemPageNum = 1
      this.loadItems()
    },
    clearVersion() {
      this.selectedVersion = null
      this.itemPageNum = 1
      this.loadItems()
    },
    loadItems() {
      if (!this.detail.id) return
      this.itemsLoading = true
      const params = { pageNum: this.itemPageNum, pageSize: this.itemPageSize }
      const request = this.selectedVersion
        ? dpService.datasetVersionItems(this.detail.id, this.selectedVersion.id, params)
        : dpService.datasetItems(this.detail.id, params)
      request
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
    openText() {
      this.textContent = ''
      this.textVisible = true
    },
    submitText() {
      const contents = (this.textContent || '')
        .split(/\r?\n/)
        .map(x => x.trim())
        .filter(Boolean)
      if (!contents.length) {
        this.$message.warning('请至少输入一条文本')
        return
      }
      this.addingText = true
      dpService
        .datasetAddText(this.detail.id, contents)
        .then(res => {
          this.textVisible = false
          this.$message.success('已录入 ' + ((res.data && res.data.added) || contents.length) + ' 条')
          this.loadItems()
        })
        .finally(() => {
          this.addingText = false
        })
    },
    chooseFiles() {
      this.$refs.fileInput.click()
    },
    onFiles(event) {
      const files = Array.from(event.target.files || [])
      event.target.value = ''
      if (!files.length) return
      this.uploading = true
      dpService
        .datasetUpload(this.detail.id, files)
        .then(res => {
          this.$message.success('已上传 ' + ((res.data && res.data.added) || files.length) + ' 个样本')
          this.loadItems()
        })
        .finally(() => {
          this.uploading = false
        })
    },
    deleteItem(record) {
      dpService.datasetItemDelete(record.itemId).then(() => {
        this.$message.success('样本已删除')
        this.loadItems()
      })
    },
    openSample(record) {
      this.sampleDetail = record || {}
      this.sampleVisible = true
    },
    isImageSample(record) {
      if (!record || !record.fileUrl) return false
      const mime = String(record.mimeType || '').toLowerCase()
      return mime.indexOf('image/') === 0 || (this.detail && this.detail.dataType === 'IMAGE')
    },
    formatSize(size) {
      const value = Number(size || 0)
      if (!value) return '-'
      if (value >= 1024 * 1024) return (value / 1024 / 1024).toFixed(1) + ' MB'
      if (value >= 1024) return (value / 1024).toFixed(1) + ' KB'
      return value + ' B'
    },
    typeName(code) {
      const hit = DATA_TYPES.find(t => t.code === code)
      return hit ? hit.name : code
    },
    shortHash(value) {
      if (!value) return '-'
      return value.length > 12 ? value.slice(0, 12) + '…' : value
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
  margin-bottom: 8px;
}
.dp-detail-title {
  font-size: 20px;
  font-weight: 600;
  color: #17212b;
}
.dp-detail-meta {
  display: flex;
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
  font-size: 18px;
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
.dp-muted {
  color: #5c6875;
  font-weight: 400;
}
.dp-ok {
  color: #0b6b5d;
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
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
.dp-link {
  margin-left: 8px;
  font-weight: 400;
}
.dp-sample-cell {
  min-width: 0;
  line-height: 1.6;
}
.dp-sample-text {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: #33424f;
  font-size: 13px;
  line-height: 1.65;
  white-space: normal;
  word-break: break-word;
  cursor: pointer;
  transition: color 0.15s ease;
}
.dp-sample-text:hover {
  color: #0b6b5d;
}
.dp-sample-sub {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 3px;
  font-size: 11px;
  color: #7b8794;
}
.dp-sample-more {
  font-size: 12px;
  color: #0b6b5d;
  cursor: pointer;
}
.dp-sample-more:hover {
  color: #075247;
  text-decoration: underline;
}
.dp-sample-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dp-sample-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
}
.dp-sample-media {
  padding: 10px;
  text-align: center;
  background: #f7fafb;
  border: 1px solid #e1e9ec;
  border-radius: 12px;
}
.dp-sample-image {
  display: block;
  max-width: 100%;
  max-height: 420px;
  margin: 0 auto;
  border-radius: 8px;
}
.dp-sample-content {
  margin: 0;
  padding: 12px 14px;
  max-height: 460px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  color: #1f2d3a;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.8;
  background: #f7fafb;
  border: 1px solid #e1e9ec;
  border-radius: 12px;
}
.dp-sample-actions {
  font-size: 12px;
  text-align: right;
}
.dp-upload-tip {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: -4px 0 10px;
  padding: 7px 10px;
  border-radius: 8px;
  background: #f4faf8;
  border: 1px solid #dfeeea;
  color: #45605b;
  font-size: 12px;
  line-height: 1.55;
}
.dp-upload-tip .anticon {
  margin-top: 2px;
  color: #0b6b5d;
}
</style>
