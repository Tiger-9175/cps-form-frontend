<!--
  AttachmentSlot —— 附件槽位（上传 + 列表）
  绑定 (resultId, fieldKey)；fieldKey 即附件类字段 = 材料类别槽位。
  ★ ATTACHMENT 字段不绑定 formData，值落 RESULT_ATTACHMENT 表
  ★ :before-upload 返回 false + 手动 FormData 提交（沿用项目既有范式）
-->
<template>
  <div class="attachment-slot">
    <div class="attachment-hint">
      <a-icon type="paper-clip" />
      材料类别：<strong>{{ materialName || fieldKey }}</strong>
      <span v-if="!resultId" class="text-muted">（保存成果后可上传附件）</span>
    </div>

    <a-upload-dragger
      :multiple="true"
      :disabled="uploadDisabled"
      :show-upload-list="false"
      :before-upload="beforeUpload"
      :accept="accept"
      class="attachment-dragger"
    >
      <p class="ant-upload-drag-icon"><a-icon type="cloud-upload" /></p>
      <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
      <p class="ant-upload-hint">
        支持 pdf / doc / docx / xls / xlsx / ppt / pptx / txt / png / jpg / jpeg，单个文件不超过 50MB
      </p>
    </a-upload-dragger>

    <!-- 上传进度 -->
    <div v-if="uploading" class="upload-progress">
      <a-progress :percent="percent" size="small" />
      <span class="text-muted">{{ uploadingName }}</span>
    </div>

    <!-- 已上传列表 -->
    <a-spin :spinning="loading">
      <div v-if="list.length" class="attachment-list">
        <div v-for="att in list" :key="att.id" class="attachment-item">
          <a-icon :type="iconOf(att)" />
          <span class="attachment-name" :title="att.fileName">{{ att.fileName }}</span>
          <span class="attachment-meta">{{ formatSize(att.fileSize) }}</span>

          <a-button v-if="previewable(att)" type="link" size="small" @click="$emit('preview', att)">预览</a-button>
          <a-button type="link" size="small" @click="onDownload(att)">下载</a-button>
          <a-popconfirm
            v-if="!uploadDisabled"
            title="确认删除该附件？"
            ok-text="删除"
            cancel-text="取消"
            @confirm="onRemove(att)"
          >
            <a-button type="link" size="small" class="danger-link">删除</a-button>
          </a-popconfirm>
        </div>
      </div>
      <a-empty v-else-if="!loading" description="暂无附件" :image-style="{ height: '40px' }" />
    </a-spin>
  </div>
</template>

<script>
import resultAttachmentService from '../data/resultAttachmentService'
import { formatSize } from '../utils/fieldType'

const MAX_SIZE = 50 * 1024 * 1024
const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg'

export default {
  name: 'AttachmentSlot',
  props: {
    resultId: { type: [Number, String], default: null },
    fieldKey: { type: String, required: true },
    materialName: { type: String, default: '' },
    disabled: { type: Boolean, default: false }
  },
  data() {
    return {
      list: [],
      loading: false,
      uploading: false,
      percent: 0,
      uploadingName: '',
      accept: ACCEPT
    }
  },
  computed: {
    uploadDisabled() {
      return this.disabled || !this.resultId
    }
  },
  watch: {
    resultId: {
      immediate: true,
      handler(v) {
        if (v) this.loadList()
        else this.list = []
      }
    }
  },
  methods: {
    formatSize,
    async loadList() {
      if (!this.resultId) return
      this.loading = true
      try {
        const all = await resultAttachmentService.listByResult(this.resultId)
        // 只展示本槽位（材料类别）的附件
        this.list = all.filter(a => String(a.fieldKey) === String(this.fieldKey))
      } catch (e) {
        this.list = []
      } finally {
        this.loading = false
      }
    },
    /** 返回 false 阻止自动上传，改由本组件手动 FormData 提交 */
    beforeUpload(file) {
      if (this.uploadDisabled) return false
      if (file.size > MAX_SIZE) {
        this.$message.error(`「${file.name}」超过 50MB 限制`)
        return false
      }
      this.doUpload(file)
      return false
    },
    async doUpload(file) {
      this.uploading = true
      this.percent = 0
      this.uploadingName = file.name
      try {
        await resultAttachmentService.upload(file, this.resultId, this.fieldKey, p => { this.percent = p })
        this.$message.success(`「${file.name}」上传成功`)
        await this.loadList()
        this.$emit('uploaded', this.list)
      } catch (e) {
        // request.js 已统一提示错误
      } finally {
        this.uploading = false
        this.percent = 0
        this.uploadingName = ''
      }
    },
    async onRemove(att) {
      try {
        await resultAttachmentService.remove(att.id)
        this.$message.success('删除成功')
        await this.loadList()
        this.$emit('removed', att.id)
      } catch (e) {
        // 已提示
      }
    },
    onDownload(att) {
      resultAttachmentService.download(att.id, att.fileName)
    },
    previewable(att) {
      return resultAttachmentService.isPreviewable(att)
    },
    iconOf(att) {
      const kind = resultAttachmentService.previewKind(att)
      if (kind === 'pdf') return 'file-pdf'
      if (kind === 'image') return 'file-image'
      return 'file'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.attachment-slot {
  .attachment-dragger {
    ::v-deep .ant-upload.ant-upload-drag {
      padding: 6px 0;
    }
  }

  .upload-progress {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .danger-link {
    color: @error-color;
  }
}
</style>
