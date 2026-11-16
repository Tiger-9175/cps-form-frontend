<!--
  ImportResultModal —— 批量导入结果展示（09 设计 §4，T-R3）
  展示 total/success/fail 汇总 + 失败行明细表（行号 / 字段 / 原因），横向可滚 + 分页。
-->
<template>
  <a-modal
    title="批量导入结果"
    :visible="visible"
    :footer="null"
    :width="720"
    @cancel="$emit('close')"
  >
    <template v-if="result">
      <a-alert
        :type="result.fail === 0 ? 'success' : 'warning'"
        show-icon
        class="mb-sm"
        :message="`共 ${result.total} 行：成功 ${result.success} 条，失败 ${result.fail} 条`"
      />
      <a-alert
        v-if="result.fail === 0 && (result.createdIds || []).length"
        type="info"
        show-icon
        :message="`已创建记录 ID：${result.createdIds.join('、')}${result.createdIds.length >= 20 ? ' …（仅展示前 20 条）' : ''}`"
      />
      <a-table
        :columns="columns"
        :data-source="errorRows"
        size="small"
        :scroll="{ x: 480 }"
        :pagination="{ pageSize: 10, showSizeChanger: false }"
        row-key="key"
      />
      <a-empty v-if="!errorRows.length" description="无失败行" />
      <p class="tip">失败行可修正后与未导入数据一并重新上传（成功行不会重复导入）。</p>
    </template>
  </a-modal>
</template>

<script>
export default {
  name: 'ImportResultModal',
  props: {
    visible: { type: Boolean, default: false },
    result: { type: Object, default: null }
  },
  data() {
    return {
      columns: [
        { title: '行号', dataIndex: 'rowNo', width: 80 },
        { title: '字段', dataIndex: 'field', width: 160 },
        { title: '失败原因', dataIndex: 'message' }
      ]
    }
  },
  computed: {
    errorRows() {
      const errs = (this.result && this.result.errors) || []
      return errs.map((e, i) => ({
        key: i,
        rowNo: e.rowNo,
        field: e.field || '—',
        message: e.message || '未知原因'
      }))
    }
  }
}
</script>

<style scoped>
.mb-sm {
  margin-bottom: 12px;
}
.tip {
  margin: 12px 0 0;
  color: #999;
  font-size: 12px;
}
</style>
