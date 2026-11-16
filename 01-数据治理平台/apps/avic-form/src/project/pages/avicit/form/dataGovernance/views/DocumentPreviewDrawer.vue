<!--
  文档预览抽屉（V5.4 非结构化数据治理）
  功能：根据文档类型显示不同预览内容 + 元数据 + 版本历史
-->
<template>
  <a-drawer
    :title="document ? document.docName : '文档预览'"
    placement="right"
    :visible="visible"
    width="700"
    @close="$emit('close')"
  >
    <div v-if="document" class="preview-container">
      <!-- 文件预览区 -->
      <div class="preview-body">
        <!-- PDF 预览 -->
        <template v-if="isPdf">
          <iframe
            :src="'/api/form/document/' + document.id + '/file'"
            class="pdf-iframe"
            frameborder="0"
          />
        </template>
        <!-- 图片预览 -->
        <template v-else-if="isImage">
          <div class="image-preview">
            <img
              :src="'/api/form/document/' + document.id + '/file'"
              :alt="document.docName"
              class="preview-image"
            />
          </div>
        </template>
        <!-- 其他类型 -->
        <template v-else>
          <div class="file-info-preview">
            <a-icon type="file-unknown" class="file-icon" />
            <div class="file-name">{{ document.docName }}</div>
            <div class="file-type-tag">
              <a-tag :color="getTypeColor(document.docType)">{{ document.docType || '未知类型' }}</a-tag>
            </div>
            <div class="file-size">{{ formatFileSize(document.fileSize) }}</div>
            <a-button type="primary" @click="$emit('download', document)" style="margin-top: 16px">
              <a-icon type="download" /> 下载文件
            </a-button>
          </div>
        </template>
      </div>

      <!-- 元数据面板 -->
      <a-divider orientation="left">文档信息</a-divider>
      <a-descriptions :column="2" size="small" bordered>
        <a-descriptions-item label="文档名称">{{ document.docName }}</a-descriptions-item>
        <a-descriptions-item label="类型">
          <a-tag :color="getTypeColor(document.docType)">{{ document.docType || '-' }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="分类">
          <a-tag :color="getCategoryColor(document.category)">{{ getCategoryLabel(document.category) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="大小">{{ formatFileSize(document.fileSize) }}</a-descriptions-item>
        <a-descriptions-item label="版本号">{{ document.version || 'v1.0' }}</a-descriptions-item>
        <a-descriptions-item label="描述" :span="2">{{ document.description || '暂无描述' }}</a-descriptions-item>
        <a-descriptions-item label="关联表">{{ document.relatedTable || '-' }}</a-descriptions-item>
        <a-descriptions-item label="标签">{{ document.tags || '-' }}</a-descriptions-item>
        <a-descriptions-item label="上传时间" :span="2">{{ document.createTime || '-' }}</a-descriptions-item>
      </a-descriptions>

      <!-- 版本历史 -->
      <a-divider orientation="left">版本历史</a-divider>
      <a-spin :spinning="loadingVersions">
        <a-timeline v-if="versionList.length" style="margin-top: 16px">
          <a-timeline-item
            v-for="v in versionList"
            :key="v.id"
            :color="v.isCurrent ? 'blue' : 'gray'"
          >
            <div class="version-item">
              <span class="version-label">v{{ v.versionNo }}</span>
              <span class="version-time">{{ v.createTime || '-' }}</span>
              <span v-if="v.isCurrent">
                <a-tag color="blue" size="small">当前</a-tag>
              </span>
            </div>
            <div class="version-desc">{{ v.changeDesc || '-' }}</div>
          </a-timeline-item>
        </a-timeline>
        <a-empty v-else description="暂无版本历史" :image-style="{ height: '50px' }" />
      </a-spin>
    </div>
    <div v-else class="empty-preview">
      <a-empty description="请选择文档" />
    </div>
  </a-drawer>
</template>

<script>
import documentService from '../services/documentService'

var CATEGORY_MAP = {
  'TECH_DOC': '技术文档',
  'AIRWORTHINESS': '适航文件',
  'ENGINEERING': '工程图纸',
  'STANDARD': '标准规范',
  'OTHER': '其他'
}
var CATEGORY_COLORS = {
  'TECH_DOC': 'blue',
  'AIRWORTHINESS': 'orange',
  'ENGINEERING': 'cyan',
  'STANDARD': 'purple',
  'OTHER': 'default'
}
var TYPE_COLORS = {
  'PDF': 'red',
  'DOCX': 'blue',
  'XLSX': 'green',
  'PNG': 'purple',
  'JPG': 'orange',
  'DWG': 'cyan',
  'TXT': 'default'
}

export default {
  name: 'DocumentPreviewDrawer',
  props: {
    visible: { type: Boolean, default: false },
    document: { type: Object, default: null }
  },
  data() {
    return {
      versionList: [],
      loadingVersions: false
    }
  },
  computed: {
    isPdf() {
      return this.document && this.document.docType === 'PDF'
    },
    isImage() {
      return this.document && (this.document.docType === 'PNG' || this.document.docType === 'JPG' || this.document.docType === 'JPEG')
    }
  },
  watch: {
    visible(val) {
      if (val && this.document && this.document.id) {
        this.loadVersions()
      } else {
        this.versionList = []
      }
    }
  },
  methods: {
    async loadVersions() {
      if (!this.document || !this.document.id) return
      this.loadingVersions = true
      try {
        var res = await documentService.getVersions(this.document.id)
        this.versionList = res.data || []
      } catch (e) {
        this.versionList = []
      } finally {
        this.loadingVersions = false
      }
    },
    getCategoryLabel(cat) {
      return CATEGORY_MAP[cat] || cat || '-'
    },
    getCategoryColor(cat) {
      return CATEGORY_COLORS[cat] || 'default'
    },
    getTypeColor(type) {
      return TYPE_COLORS[type] || 'default'
    },
    formatFileSize(bytes) {
      if (!bytes && bytes !== 0) return '-'
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }
  }
}
</script>

<style scoped>
.preview-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.preview-body {
  min-height: 300px;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 16px;
}
.pdf-iframe {
  width: 100%;
  height: 500px;
}
.image-preview {
  text-align: center;
  padding: 16px;
  background: #fafafa;
}
.preview-image {
  max-width: 100%;
  max-height: 500px;
  object-fit: contain;
}
.file-info-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 16px;
  background: #fafafa;
}
.file-icon {
  font-size: 64px;
  color: #bfbfbf;
  margin-bottom: 16px;
}
.file-name {
  font-size: 16px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 8px;
}
.file-type-tag {
  margin-bottom: 8px;
}
.file-size {
  color: #8c8c8c;
  font-size: 13px;
}
.version-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.version-label {
  font-weight: 600;
  color: #262626;
}
.version-time {
  font-size: 12px;
  color: #8c8c8c;
}
.version-desc {
  font-size: 12px;
  color: #595959;
  margin-top: 4px;
}
.empty-preview {
  padding-top: 80px;
}
</style>
