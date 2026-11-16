<template>
  <a-modal :visible="visible" title="批量导入关系配置" width="720px" @cancel="handleCancel" :footer="null">
    <a-radio-group v-model="importMode" style="margin-bottom:12px;">
      <a-radio-button value="file">CSV文件上传</a-radio-button>
      <a-radio-button value="paste">剪贴板粘贴</a-radio-button>
    </a-radio-group>

    <!-- 文件上传模式 -->
    <div v-if="importMode === 'file'" style="margin-bottom:12px;">
      <a-button @click="downloadTemplate" size="small" style="margin-bottom:8px;">下载CSV模板</a-button>
      <br/>
      <input type="file" ref="fileInput" accept=".csv" @change="handleFileChange" style="margin:8px 0;" />
      <a-button type="primary" @click="uploadFile" :loading="parsing" :disabled="!selectedFile">上传并预览</a-button>
    </div>

    <!-- 剪贴板粘贴模式 -->
    <div v-else style="margin-bottom:12px;">
      <a-textarea v-model="pasteText" :rows="6" placeholder="从Excel复制数据粘贴到此处（每行一条记录，逗号分隔）"></a-textarea>
      <a-button type="primary" @click="parsePaste" :loading="parsing" :disabled="!pasteText" style="margin-top:8px;">解析并预览</a-button>
    </div>

    <!-- 预览结果 -->
    <div v-if="preview" style="margin-top:12px;">
      <a-alert type="info" style="margin-bottom:8px;">
        <template #message>
          总计 {{ preview.total }} 行 | 通过 {{ preview.valid }} | 失败 {{ preview.failed }}
        </template>
      </a-alert>
      <vxe-table :data="preview.details" size="small" max-height="300">
        <vxe-column field="row" title="#" width="50" />
        <vxe-column field="childTable" title="子表" width="140" />
        <vxe-column field="childColumn" title="子表字段" width="120" />
        <vxe-column field="parentTable" title="主表" width="140" />
        <vxe-column field="parentColumn" title="主表字段" width="120" />
        <vxe-column field="status" title="状态" width="70">
          <template #default="{ row }">
            <a-tag :color="row.status === 'VALID' ? 'green' : 'red'">{{ row.status === 'VALID' ? '通过' : '失败' }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="message" title="说明" min-width="150" />
      </vxe-table>
      <div style="text-align:right;margin-top:12px;">
        <a-button @click="handleCancel">取消</a-button>
        <a-button type="primary" @click="confirmImport" :loading="importing" :disabled="preview.valid === 0" style="margin-left:8px;">
          确认导入 {{ preview.valid }} 条
        </a-button>
      </div>
    </div>
  </a-modal>
</template>
<script>
import { post } from '../utils/request'

export default {
  name: 'ImportRelationModal',
  props: { visible: { type: Boolean, default: false } },
  data: function() {
    return {
      importMode: 'file',
      selectedFile: null,
      pasteText: '',
      parsing: false,
      importing: false,
      preview: null
    }
  },
  methods: {
    downloadTemplate: function() {
      window.open('/api/form/relation/import-template', '_blank')
    },
    handleFileChange: function(e) {
      this.selectedFile = e.target.files ? e.target.files[0] : null
    },
    uploadFile: function() {
      var self = this
      if (!self.selectedFile) return
      self.parsing = true
      var formData = new FormData()
      formData.append('file', self.selectedFile)
      // 使用 XMLHttpRequest 上传（兼容内网环境）
      var xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/form/relation/import-csv')
      xhr.onload = function() {
        self.parsing = false
        try {
          var res = JSON.parse(xhr.responseText)
          if (res.success) self.preview = res.data
          else self.$message.error(res.message || '解析失败')
        } catch(e) { self.$message.error('响应解析失败') }
      }
      xhr.onerror = function() { self.parsing = false; self.$message.error('上传失败') }
      xhr.send(formData)
    },
    parsePaste: function() {
      var self = this
      self.parsing = true
      var text = self.pasteText.replace(/\t/g, ',')
      var formData = new FormData()
      formData.append('text', text)
      var xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/form/relation/import-csv')
      xhr.onload = function() {
        self.parsing = false
        try {
          var res = JSON.parse(xhr.responseText)
          if (res.success) self.preview = res.data
          else self.$message.error(res.message || '解析失败')
        } catch(e) { self.$message.error('响应解析失败') }
      }
      xhr.onerror = function() { self.parsing = false; self.$message.error('请求失败') }
      xhr.send(formData)
    },
    confirmImport: function() {
      var self = this
      var validRows = []
      for (var i = 0; i < self.preview.details.length; i++) {
        var row = self.preview.details[i]
        if (row.status === 'VALID') validRows.push(row)
      }
      self.importing = true
      post('/relation/import-confirm', { rows: validRows }).then(function(res) {
        if (res.success) {
          self.$message.success('成功导入 ' + (res.data ? res.data.inserted : validRows.length) + ' 条关系')
          self.$emit('import-success')
          self.handleCancel()
        } else {
          self.$message.error(res.message || '导入失败')
        }
      }).catch(function(e) {
        self.$message.error('导入失败: ' + (e.message || '网络错误'))
      }).then(function() { self.importing = false })
    },
    handleCancel: function() {
      this.preview = null
      this.selectedFile = null
      this.pasteText = ''
      if (this.$refs.fileInput) this.$refs.fileInput.value = ''
      this.$emit('update:visible', false)
    }
  }
}
</script>
