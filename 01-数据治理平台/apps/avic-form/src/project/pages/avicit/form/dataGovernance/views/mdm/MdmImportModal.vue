<!--
  MDM 批量导入弹窗
  @since 2026-08-06
-->
<template>
  <a-modal
    :visible="visible"
    title="批量导入主数据记录"
    width="720px"
    :confirm-loading="importing"
    @ok="$emit('import-submit')"
    @cancel="$emit('close')"
  >
    <a-alert type="info" showIcon style="margin-bottom: 16px">
      <template slot="message">
        当前域：{{ domainName }}
      </template>
      <template slot="description">
        支持 JSON 格式，每行一条记录。必填字段：<code>recordName</code>；可选：<code>recordCode</code>（留空自动生成）、<code>attributes</code>、<code>status</code>。
      </template>
    </a-alert>

    <a-tabs default-active-key="paste">
      <a-tab-pane key="paste" tab="粘贴 JSON">
        <a-textarea
          v-model="localJsonText"
          :rows="12"
          placeholder='[
  {
    "recordName": "北京航枢科技有限公司",
    "attributes": { "name": "北京航枢科技有限公司", "tax_id": "91110000MA01ABC23X", "legal_person": "张三" },
    "status": "DRAFT"
  },
  {
    "recordName": "上海数据科技有限公司",
    "attributes": { "name": "上海数据科技有限公司", "tax_id": "91310000MA01FLK45Y" }
  }
]'
          style="font-family: monospace; font-size: 12px"
        />
        <div style="margin-top: 8px; color: #999; font-size: 12px">
          提示：recordCode 重复的记录将自动跳过；recordName 为空的行将记为失败。
        </div>
      </a-tab-pane>
      <a-tab-pane key="file" tab="上传文件">
        <a-upload-dragger
          :file-list="localFileList"
          :before-upload="handleFile"
          accept=".json,.txt"
          :max-count="1"
        >
          <p class="ant-upload-drag-icon"><a-icon type="inbox" /></p>
          <p class="ant-upload-text">点击或拖拽 JSON 文件到此处</p>
          <p class="ant-upload-hint">文件内容须为 JSON 数组，每个元素为一条记录对象</p>
        </a-upload-dragger>
      </a-tab-pane>
    </a-tabs>

    <div v-if="importResult" style="margin-top: 16px">
      <a-divider>导入结果</a-divider>
      <a-row :gutter="16">
        <a-col :span="6"><a-statistic title="总行数" :value="importResult.totalRows" /></a-col>
        <a-col :span="6"><a-statistic title="成功" :value="importResult.successCount" :value-style="{ color: '#52c41a' }" /></a-col>
        <a-col :span="6"><a-statistic title="跳过" :value="importResult.skippedCount" :value-style="{ color: '#faad14' }" /></a-col>
        <a-col :span="6"><a-statistic title="失败" :value="importResult.failedCount" :value-style="{ color: '#f5222d' }" /></a-col>
      </a-row>
      <a-table
        v-if="(importResult.failedList || []).length > 0"
        :columns="importFailColumns"
        :data-source="importResult.failedList"
        row-key="rowNum"
        size="small"
        :pagination="{ pageSize: 5 }"
        style="margin-top: 12px"
      >
        <template slot="type" slot-scope="text">
          <a-tag :color="text === 'SKIPPED' ? 'orange' : 'red'">{{ text }}</a-tag>
        </template>
      </a-table>
    </div>
  </a-modal>
</template>

<script>
export default {
  name: 'MdmImportModal',
  props: {
    visible: { type: Boolean, default: false },
    domainName: { type: String, default: '-' },
    importing: { type: Boolean, default: false },
    importResult: { type: Object, default: null }
  },
  data() {
    return {
      localJsonText: '',
      localFileList: [],
      importFailColumns: [
        { title: '行号', dataIndex: 'rowNum', key: 'rowNum', width: 60 },
        { title: '记录名称', dataIndex: 'recordName', key: 'recordName', ellipsis: true },
        { title: '类型', dataIndex: 'type', key: 'type', width: 90, scopedSlots: { customRender: 'type' } },
        { title: '原因', dataIndex: 'reason', key: 'reason', ellipsis: true }
      ]
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.localJsonText = ''
        this.localFileList = []
      }
    }
  },
  methods: {
    handleFile(file) {
      this.localFileList = [file]
      const reader = new FileReader()
      reader.onload = (e) => {
        this.localJsonText = e.target.result
        this.$message.success('文件已读取：' + file.name)
      }
      reader.onerror = () => {
        this.$message.error('文件读取失败')
      }
      reader.readAsText(file)
      return false
    },
    getJsonText() {
      return (this.localJsonText || '').trim()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../mdm-table.less';
</style>
