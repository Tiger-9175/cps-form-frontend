<!--
  对话输入区
  · Enter 发送、Shift+Enter 换行（与主流对话产品一致）
  · 流式生成中按钮切换为「停止」，可中断本次回答
  · 输入为空且无附件、或不可用时禁用发送，避免空请求
  · 智能体开启「允许上传附件」时才显示上传入口：文件先传到后端中转的 Dify
    /files/upload，拿到 fileId 后随提问一起提交（部分 Dify 工作流以附件为输入）
-->
<template>
  <div class="chat-composer">
    <div class="composer-box" :class="{ 'is-disabled': disabled }">
      <div v-if="files.length" class="composer-files">
        <a-tag
          v-for="(f, i) in files"
          :key="f.uploadFileId"
          :title="f.fileName"
          :closable="!streaming"
          class="composer-file"
          @close="removeFile(i)"
        >
          <a-icon :type="fileIcon(f.fileType)" />
          {{ shorten(f.fileName) }}
        </a-tag>
      </div>
      <a-textarea
        v-model="text"
        class="composer-input"
        :auto-size="{ minRows: 2, maxRows: 6 }"
        :placeholder="placeholder"
        :disabled="disabled"
        :max-length="4000"
        @keydown="onKeydown"
      />
      <div class="composer-bar">
        <span class="composer-tip">
          <template v-if="disabled">{{ disabledTip }}</template>
          <template v-else-if="uploading">附件上传中…</template>
          <template v-else>Enter 发送 · Shift + Enter 换行</template>
        </span>
        <div class="composer-actions">
          <a-upload
            v-if="allowAttachment"
            :multiple="true"
            :show-upload-list="false"
            :disabled="disabled || streaming || uploading"
            :before-upload="beforeUpload"
            class="composer-upload"
          >
            <a-tooltip :title="uploading ? '附件上传中' : '上传附件（最多 5 个，单个不超过 15MB）'">
              <a-button size="small" type="link" icon="paper-clip" :loading="uploading" />
            </a-tooltip>
          </a-upload>
          <span class="composer-count">{{ text.length }}/4000</span>
          <a-button v-if="streaming" size="small" icon="stop" @click="$emit('stop')">停止</a-button>
          <a-button
            v-else
            type="primary"
            size="small"
            icon="send"
            :disabled="disabled || uploading || (!text.trim() && !files.length)"
            @click="submit"
          >发送</a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import agentChatService from '../data/agentChatService'

/** 单次提问最多携带的附件数（与后端上限保持一致） */
const MAX_FILES = 5

/** 单个附件大小上限（Dify 文档类默认 15MB） */
const MAX_FILE_SIZE = 15 * 1024 * 1024

export default {
  name: 'ChatComposer',
  props: {
    /** 是否禁止输入（无智能体 / 智能体未绑定对话应用） */
    disabled: {
      type: Boolean,
      default: false
    },
    /** 是否正在流式生成 */
    streaming: {
      type: Boolean,
      default: false
    },
    placeholder: {
      type: String,
      default: '输入你的问题，Enter 发送'
    },
    disabledTip: {
      type: String,
      default: '当前不可发送'
    },
    /** 当前智能体 ID（附件上传需要） */
    agentId: {
      type: [Number, String],
      default: null
    },
    /** 是否允许上传附件（由智能体配置 allowAttachment 决定） */
    allowAttachment: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      text: '',
      /** 已上传成功、待随下一条提问发送的附件 */
      files: [],
      uploading: false
    }
  },
  methods: {
    onKeydown(e) {
      // Enter 发送；Shift+Enter / 输入法组合键保持换行
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return
      e.preventDefault()
      this.submit()
    },
    /**
     * 选择文件后立即上传（返回 false 阻止 a-upload 的自动上传行为）。
     *
     * 上传成功才加入待发送列表；失败时拦截器已提示，不污染输入区。
     */
    beforeUpload(file) {
      if (!this.allowAttachment || this.disabled || this.streaming) return false
      if (!this.agentId) {
        this.warn('请先选择智能体')
        return false
      }
      if (this.files.length >= MAX_FILES) {
        this.warn('一次最多携带 ' + MAX_FILES + ' 个附件')
        return false
      }
      if (file.size > MAX_FILE_SIZE) {
        this.warn('单个附件不能超过 15MB')
        return false
      }
      if (this.files.some(f => f.fileName === file.name && f.size === file.size)) {
        this.warn('该附件已添加')
        return false
      }
      this.uploading = true
      const self = this
      agentChatService.uploadFile(this.agentId, file)
        .then(function (res) {
          const data = (res && res.data) || {}
          if (!data.uploadFileId) throw new Error('上传失败：未返回文件标识')
          self.files.push({
            uploadFileId: data.uploadFileId,
            fileName: data.fileName || file.name,
            fileType: data.fileType || 'document',
            size: data.size || file.size
          })
        })
        .catch(function () {
          // 请求拦截器已提示具体原因，这里不重复弹窗
        })
        .then(function () {
          self.uploading = false
        })
      return false
    },
    removeFile(index) {
      this.files.splice(index, 1)
    },
    submit() {
      if (this.disabled || this.streaming || this.uploading) return
      const value = (this.text || '').trim()
      // 允许「只发附件不写文字」：Dify 工作流常以文件作为唯一输入
      if (!value && !this.files.length) return
      const attachments = this.files.map(f => ({
        uploadFileId: f.uploadFileId,
        fileName: f.fileName
      }))
      this.$emit('send', value, attachments)
      this.text = ''
      this.files = []
    },
    /** 供父组件回填（如点击推荐问题） */
    setText(value) {
      this.text = value || ''
    },
    focus() {
      const el = this.$el && this.$el.querySelector('textarea')
      if (el) el.focus()
    },
    shorten(name) {
      const s = String(name || '')
      return s.length > 18 ? s.slice(0, 18) + '…' : s
    },
    fileIcon(type) {
      return { image: 'picture', audio: 'audio', video: 'video' }[type] || 'file-text'
    },
    warn(msg) {
      if (this.$message) this.$message.warning(msg)
    }
  }
}
</script>

<style scoped>
.chat-composer {
  flex-shrink: 0;
  padding: 10px 16px 12px;
  background: #fff;
  border-top: 1px solid #f0f2f5;
}
.composer-box {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 8px 10px 6px;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.composer-box:focus-within {
  border-color: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.12);
}
.composer-box.is-disabled {
  background: #f8fafc;
}
.composer-files {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}
.composer-file {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #f5f3ff;
  border-color: #ddd6fe;
  color: #6d28d9;
}
.composer-input {
  border: none !important;
  box-shadow: none !important;
  padding: 0;
  resize: none;
  font-size: 14px;
}
.composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}
.composer-tip {
  font-size: 12px;
  color: #94a3b8;
}
.composer-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.composer-upload {
  display: inline-flex;
  align-items: center;
}
.composer-upload :deep(.ant-btn-link) {
  padding: 0 2px;
  color: #8c8c8c;
}
.composer-upload :deep(.ant-btn-link:hover) {
  color: #8b5cf6;
}
.composer-count {
  font-size: 12px;
  color: #cbd5e1;
}
</style>
