<!--
  文档上传弹窗（V5.4 非结构化数据治理）
  功能：文档信息填写 + 拖拽上传
-->
<template>
  <a-modal
    :visible="visible"
    title="上传文档"
    width="560px"
    :confirm-loading="submitting"
    @ok="handleSubmit"
    @cancel="$emit('close')"
  >
    <a-form-model :model="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
      <a-form-model-item label="文档名称" required>
        <a-input v-model="form.docName" placeholder="请输入文档名称" />
      </a-form-model-item>
      <a-form-model-item label="分类">
        <a-select v-model="form.category" placeholder="选择文档分类" allow-clear>
          <a-select-option value="TECH_DOC">技术文档</a-select-option>
          <a-select-option value="AIRWORTHINESS">适航文件</a-select-option>
          <a-select-option value="ENGINEERING">工程图纸</a-select-option>
          <a-select-option value="STANDARD">标准规范</a-select-option>
          <a-select-option value="OTHER">其他</a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item label="文档类型">
        <a-input v-model="form.docType" placeholder="自动从文件名推断" disabled />
      </a-form-model-item>
      <a-form-model-item label="描述">
        <a-textarea v-model="form.description" :rows="3" placeholder="文档描述" />
      </a-form-model-item>
      <a-form-model-item label="关联表">
        <a-input v-model="form.relatedTable" placeholder="关联的数据表名（可选）" />
      </a-form-model-item>
      <a-form-model-item label="上传文件" required>
        <a-upload-dragger
          :before-upload="beforeUpload"
          :file-list="fileList"
          :remove="handleRemove"
          name="file"
        >
          <p class="ant-upload-drag-icon">
            <a-icon type="inbox" />
          </p>
          <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
          <p class="ant-upload-hint">支持单个文件上传</p>
        </a-upload-dragger>
        <div v-if="selectedFile" style="margin-top: 8px; font-size: 12px; color: #8c8c8c">
          已选择：{{ selectedFile.name }}（{{ formatSize(selectedFile.size) }}）
        </div>
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
import documentService from '../services/documentService'

var EMPTY_FORM = {
  docName: '',
  category: '',
  docType: '',
  description: '',
  relatedTable: ''
}

export default {
  name: 'DocumentUploadModal',
  props: {
    visible: { type: Boolean, default: false }
  },
  data() {
    return {
      form: { ...EMPTY_FORM },
      fileList: [],
      selectedFile: null,
      submitting: false
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.form = { ...EMPTY_FORM }
        this.fileList = []
        this.selectedFile = null
      }
    }
  },
  methods: {
    extractType(filename) {
      if (!filename) return ''
      var dot = filename.lastIndexOf('.')
      if (dot < 0) return ''
      return filename.substring(dot + 1).toUpperCase()
    },
    beforeUpload(file) {
      this.selectedFile = file
      this.fileList = [{
        uid: file.uid || '-1',
        name: file.name,
        status: 'done'
      }]
      this.form.docType = this.extractType(file.name)
      if (!this.form.docName) {
        var dot = file.name.lastIndexOf('.')
        this.form.docName = dot > 0 ? file.name.substring(0, dot) : file.name
      }
      return false
    },
    handleRemove() {
      this.selectedFile = null
      this.fileList = []
      this.form.docType = ''
    },
    async handleSubmit() {
      if (!this.form.docName) {
        this.$message.error('请输入文档名称')
        return
      }
      if (!this.selectedFile) {
        this.$message.error('请选择上传文件')
        return
      }
      this.submitting = true
      try {
        var fd = new FormData()
        fd.append('docName', this.form.docName)
        fd.append('category', this.form.category)
        fd.append('docType', this.form.docType)
        fd.append('description', this.form.description)
        fd.append('relatedTable', this.form.relatedTable)
        fd.append('file', this.selectedFile)
        await documentService.upload(fd)
        this.$emit('uploaded')
      } catch (e) {
        // error handled by interceptor
      } finally {
        this.submitting = false
      }
    },
    formatSize(bytes) {
      if (!bytes) return '0 B'
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }
  }
}
</script>
