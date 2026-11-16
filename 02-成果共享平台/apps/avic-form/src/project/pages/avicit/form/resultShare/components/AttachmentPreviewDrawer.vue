<!--
  AttachmentPreviewDrawer —— 在线预览抽屉（width 700）
  PDF → iframe 内联；图片 → img；其它 → 信息卡 + 下载（Office 本期降级为下载，架构 A7）
-->
<template>
  <a-drawer
    title="附件预览"
    :visible="visible"
    :width="700"
    :body-style="{ paddingBottom: '72px' }"
    @close="$emit('close')"
  >
    <div v-if="attachment" class="preview-body">
      <!-- 预览区 -->
      <div class="preview-stage">
        <iframe
          v-if="kind === 'pdf'"
          :src="src"
          class="preview-frame"
          frameborder="0"
        />
        <img
          v-else-if="kind === 'image'"
          :src="src"
          class="preview-image"
          alt="附件预览"
        />
        <a-result
          v-else
          status="info"
          title="该文件类型暂不支持在线预览"
          sub-title="可下载后在本地打开（PDF / 图片支持在线预览）"
        >
          <template slot="extra">
            <a-button type="primary" @click="onDownload">
              <a-icon type="download" /> 下载文件
            </a-button>
          </template>
        </a-result>
      </div>

      <a-divider orientation="left">文件信息</a-divider>

      <a-descriptions :column="1" size="small" bordered>
        <a-descriptions-item label="材料类别">{{ attachment.materialName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="文件名">{{ attachment.fileName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="文件类型">{{ attachment.fileType || '-' }}</a-descriptions-item>
        <a-descriptions-item label="文件大小">{{ formatSize(attachment.fileSize) }}</a-descriptions-item>
        <a-descriptions-item label="上传人">{{ attachment.uploadBy || '-' }}</a-descriptions-item>
        <a-descriptions-item label="上传时间">{{ attachment.uploadTime || '-' }}</a-descriptions-item>
      </a-descriptions>
    </div>

    <div class="drawer-footer">
      <a-button @click="$emit('close')">关闭</a-button>
      <a-button type="primary" @click="onDownload">
        <a-icon type="download" /> 下载文件
      </a-button>
    </div>
  </a-drawer>
</template>

<script>
import resultAttachmentService from '../data/resultAttachmentService'
import { formatSize } from '../utils/fieldType'

export default {
  name: 'AttachmentPreviewDrawer',
  props: {
    visible: { type: Boolean, default: false },
    attachment: { type: Object, default: null }
  },
  computed: {
    kind() {
      return this.attachment ? resultAttachmentService.previewKind(this.attachment) : 'other'
    },
    src() {
      return this.attachment ? resultAttachmentService.previewUrl(this.attachment.id) : ''
    }
  },
  methods: {
    formatSize,
    onDownload() {
      if (this.attachment) {
        resultAttachmentService.download(this.attachment.id, this.attachment.fileName)
        this.$emit('download', this.attachment)
      }
    }
  }
}
</script>

<style lang="less" scoped>
.preview-stage {
  min-height: 300px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px;
  text-align: center;
}

.preview-frame {
  width: 100%;
  height: 500px;
  border: 0;
  background: #fff;
}

.preview-image {
  max-width: 100%;
  max-height: 500px;
  object-fit: contain;
}
</style>
