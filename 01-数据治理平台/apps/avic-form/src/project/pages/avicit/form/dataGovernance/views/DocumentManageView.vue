<!--
  文档管理页面（V5.3 新增）
  功能：非结构化数据治理 — 制度文档/标准规范/安全策略/质量报告的上传、预览、全文检索、分类统计
  样式规范：航枢设计令牌（.page-section-header + .page-title + .page-section-actions）
-->
<template>
  <div class="document-manage-page"><!-- 统计卡片 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card stat-total">
          <span class="stat-label">文档总数</span>
          <div class="stat-value">{{ stats.total }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card stat-governance">
          <span class="stat-label">治理制度</span>
          <div class="stat-value">{{ stats.byCategory && stats.byCategory.GOVERNANCE || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card stat-standard">
          <span class="stat-label">标准规范</span>
          <div class="stat-value">{{ stats.byCategory && stats.byCategory.STANDARD || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card stat-download">
          <span class="stat-label">总下载量</span>
          <div class="stat-value">{{ totalDownloads }}</div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 文档表格 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="文档列表">
      <a-table
        :columns="columns"
        :data-source="filteredDocuments"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="handleTableChange"
      >
        <span slot="fileName" slot-scope="text, record">
          <a-icon
            :type="getFileIcon(record.fileType)"
            :style="{ color: getFileIconColor(record.fileType), marginRight: '8px' }"
          />
          <a @click="previewDocument(record)">{{ record.fileName }}</a>
        </span>
        <span slot="fileSize" slot-scope="text, record">
          {{ record.fileSize }}
        </span>
        <span slot="category" slot-scope="text, record">
          <a-tag :color="getCategoryColor(record.category)">{{ getCategoryLabel(record.category) }}</a-tag>
        </span>
        <span slot="status" slot-scope="text, record">
          <a-badge
            :status="record.status === 'PUBLISHED' ? 'success' : (record.status === 'DRAFT' ? 'processing' : 'default')"
            :text="getStatusLabel(record.status)"
          />
        </span>
        <span slot="downloadCount" slot-scope="text, record">
          <a-icon type="download" style="margin-right: 4px;" />{{ record.downloadCount || 0 }}
        </span>
        <span slot="action" slot-scope="text, record">
          <a-space>
            <a-button type="link" size="small" @click="previewDocument(record)">预览</a-button>
            <a-button type="link" size="small" @click="handleDownload(record)">下载</a-button>
            <a-popconfirm
              title="确定删除该文档？"
              ok-text="确定"
              cancel-text="取消"
              @confirm="handleDelete(record.id)"
            >
              <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
            </a-popconfirm>
          </a-space>
        </span>
      </a-table>
    </a-card>

    <!-- 上传弹窗 -->
    <a-modal
      title="上传文档"
      :visible="uploadVisible"
      :confirm-loading="uploading"
      @ok="handleUploadSubmit"
      @cancel="uploadVisible = false"
      ok-text="上传"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="选择文件" required>
          <a-upload
            :before-upload="beforeUpload"
            :file-list="fileList"
            :remove="handleRemoveFile"
          >
            <a-button><a-icon type="upload" /> 选择文件</a-button>
          </a-upload>
        </a-form-item>
        <a-form-item label="文档分类" required>
          <a-select v-model="uploadForm.category" placeholder="选择分类">
            <a-select-option value="GOVERNANCE">治理制度</a-select-option>
            <a-select-option value="STANDARD">标准规范</a-select-option>
            <a-select-option value="SECURITY">安全策略</a-select-option>
            <a-select-option value="QUALITY">质量报告</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="文档描述">
          <a-textarea v-model="uploadForm.description" placeholder="简要描述文档内容" :rows="3" />
        </a-form-item>
        <a-form-item label="标签">
          <a-input v-model="uploadForm.tagInput" placeholder="输入标签，用逗号分隔" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 预览弹窗 -->
    <a-modal
      :title="'预览: ' + previewDocumentName"
      :visible="previewVisible"
      :footer="null"
      width="800px"
      @cancel="previewVisible = false"
    >
      <div class="preview-body">
        <a-descriptions :column="2" size="small" bordered>
          <a-descriptions-item label="文件名称">{{ previewData.fileName }}</a-descriptions-item>
          <a-descriptions-item label="文件类型">{{ previewData.fileType }}</a-descriptions-item>
          <a-descriptions-item label="文件大小">{{ previewData.fileSize }}</a-descriptions-item>
          <a-descriptions-item label="分类">
            <a-tag :color="getCategoryColor(previewData.category)">{{ getCategoryLabel(previewData.category) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="上传者">{{ previewData.creator }}</a-descriptions-item>
          <a-descriptions-item label="上传时间">{{ previewData.createTime }}</a-descriptions-item>
          <a-descriptions-item label="描述" :span="2">{{ previewData.description || '暂无描述' }}</a-descriptions-item>
          <a-descriptions-item label="标签" :span="2">
            <a-tag v-for="(t, i) in (previewData.tags || [])" :key="i" color="blue">{{ t }}</a-tag>
            <span v-if="!previewData.tags || !previewData.tags.length">-</span>
          </a-descriptions-item>
        </a-descriptions>
        <div class="preview-placeholder">
          <a-icon type="file-pdf" style="font-size: 64px; color: #d9d9d9;" />
          <p>{{ previewData.fileType }} 文件预览（需集成文档预览服务）</p>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import documentService from '../data/documentService'

export default {
  name: 'DocumentManageView',
  components: {},

  data() {
    return {
      loading: false,
      documents: [],
      stats: { total: 0, byCategory: {} },
      searchKeyword: '',
      filterCategory: undefined,
      filterStatus: undefined,
      pagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      columns: [
        { title: '文件名称', key: 'fileName', width: 260, scopedSlots: { customRender: 'fileName' } },
        { title: '大小', dataIndex: 'fileSize', key: 'fileSize', width: 80, scopedSlots: { customRender: 'fileSize' } },
        { title: '分类', key: 'category', width: 100, scopedSlots: { customRender: 'category' } },
        { title: '状态', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '上传者', dataIndex: 'creator', key: 'creator', width: 100 },
        { title: '上传时间', dataIndex: 'createTime', key: 'createTime', width: 160 },
        { title: '下载量', key: 'downloadCount', width: 90, scopedSlots: { customRender: 'downloadCount' } },
        { title: '操作', key: 'action', width: 180, scopedSlots: { customRender: 'action' }, align: 'center' }
      ],
      uploadVisible: false,
      uploading: false,
      uploadForm: { category: 'STANDARD', description: '', tagInput: '' },
      fileList: [],
      previewVisible: false,
      previewData: {}
    }
  },

  computed: {
    filteredDocuments() {
      return this.documents
    },
    previewDocumentName() {
      return this.previewData.fileName || ''
    },
    totalDownloads() {
      return this.documents.reduce((sum, d) => sum + (d.downloadCount || 0), 0)
    }
  },

  mounted() {
    this.loadDocuments()
  },

  methods: {
    // 顶栏「新增文档」按钮点击：打开上传文档弹窗
    handlePrimaryAction() {
      this.openUploadModal()
    },

    async loadDocuments() {
      this.loading = true
      try {
        const res = await documentService.list(
          this.searchKeyword, this.filterCategory, this.filterStatus,
          this.pagination.current, this.pagination.pageSize
        )
        this.documents = res.data || res || []
        this.pagination.total = res.total || this.documents.length
        const statsRes = await documentService.getStats()
        this.stats = statsRes || { total: 0, byCategory: {} }
      } catch (e) {
        this.$message.error('文档加载失败')
      } finally {
        this.loading = false
      }
    },

    onSearch(val) {
      this.searchKeyword = val || ''
      this.pagination.current = 1
      this.loadDocuments()
    },

    onFilterChange() {
      this.pagination.current = 1
      this.loadDocuments()
    },

    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadDocuments()
    },

    openUploadModal() {
      this.uploadForm = { category: 'STANDARD', description: '', tagInput: '' }
      this.fileList = []
      this.uploadVisible = true
    },

    beforeUpload(file) {
      this.fileList = [file]
      return false
    },

    handleRemoveFile() {
      this.fileList = []
    },

    async handleUploadSubmit() {
      if (!this.fileList.length) {
        this.$message.warning('请选择文件')
        return
      }
      if (!this.uploadForm.category) {
        this.$message.warning('请选择文档分类')
        return
      }
      this.uploading = true
      try {
        const file = this.fileList[0]
        const meta = {
          fileName: file.name,
          fileType: (file.name.split('.').pop() || '').toUpperCase(),
          category: this.uploadForm.category,
          description: this.uploadForm.description,
          tags: this.uploadForm.tagInput ? this.uploadForm.tagInput.split(',').map(t => t.trim()).filter(Boolean) : []
        }
        await documentService.upload(file, meta)
        this.$message.success('上传成功')
        this.uploadVisible = false
        this.loadDocuments()
      } catch (e) {
        this.$message.error('上传失败')
      } finally {
        this.uploading = false
      }
    },

    previewDocument(record) {
      this.previewData = { ...record }
      this.previewVisible = true
    },

    handleDownload(record) {
      const id = record.id
      if (!id) return
      const url = '/api/form/document/' + id + '/file'
      const a = document.createElement('a')
      a.href = url
      a.download = record.docName || record.fileName || 'document'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      // 更新本地下计数
      const doc = this.documents.find(d => d.id === record.id)
      if (doc) doc.downloadCount = (doc.downloadCount || 0) + 1
    },

    async handleDelete(id) {
      try {
        await documentService.delete(id)
        this.$message.success('删除成功')
        this.loadDocuments()
      } catch (e) {
        this.$message.error('删除失败')
      }
    },

    getFileIcon(fileType) {
      const map = { PDF: 'file-pdf', DOCX: 'file-word', XLSX: 'file-excel', PPTX: 'file-ppt', TXT: 'file-text' }
      return map[fileType] || 'file'
    },

    getFileIconColor(fileType) {
      const map = { PDF: '#cf1322', DOCX: '#1890ff', XLSX: '#52c41a', PPTX: '#fa8c16', TXT: '#666' }
      return map[fileType] || '#999'
    },

    getCategoryColor(category) {
      const map = { GOVERNANCE: 'purple', STANDARD: 'blue', SECURITY: 'red', QUALITY: 'green' }
      return map[category] || 'default'
    },

    getCategoryLabel(category) {
      const map = { GOVERNANCE: '治理制度', STANDARD: '标准规范', SECURITY: '安全策略', QUALITY: '质量报告' }
      return map[category] || category
    },

    getStatusLabel(status) {
      const map = { PUBLISHED: '已发布', DRAFT: '草稿', ARCHIVED: '已归档' }
      return map[status] || status
    }
  }
}
</script>

<style lang="less" scoped>
.document-manage-page {
  padding: 0;

  .stat-card {
    border-left: 4px solid transparent;
    text-align: center;

    &.stat-total { border-left-color: #1890ff; }
    &.stat-governance { border-left-color: #722ed1; }
    &.stat-standard { border-left-color: #1890ff; }
    &.stat-download { border-left-color: #52c41a; }

    .stat-label {
      font-size: 13px;
      color: #888;
      display: block;
      margin-bottom: 4px;
    }

    .stat-value {
      font-size: 28px;
      font-weight: 700;
      color: #1a1a2e;
      font-family: 'SF Mono', 'Consolas', monospace;
    }
  }

  .preview-body {
    .preview-placeholder {
      margin-top: 24px;
      padding: 48px 0;
      text-align: center;
      background: #fafafa;
      border-radius: 8px;
      border: 1px dashed #d9d9d9;

      p {
        margin-top: 12px;
        color: #999;
        font-size: 14px;
      }
    }
  }
}
</style>
