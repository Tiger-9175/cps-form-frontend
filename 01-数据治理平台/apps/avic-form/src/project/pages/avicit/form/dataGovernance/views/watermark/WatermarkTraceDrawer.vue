<!--
  溯源详情抽屉组件
  功能：展示溯源记录详情信息
-->
<template>
  <a-drawer
    title="溯源记录详情"
    :visible="visible"
    :width="520"
    @close="handleClose"
  >
    <a-descriptions v-if="data" :column="1" size="small" bordered>
      <a-descriptions-item label="水印内容">{{ data.watermarkContent }}</a-descriptions-item>
      <a-descriptions-item label="泄露URL">{{ data.leakUrl || '-' }}</a-descriptions-item>
      <a-descriptions-item label="泄露时间">{{ data.leakTime || '-' }}</a-descriptions-item>
      <a-descriptions-item label="状态">
        <a-tag :color="getTraceStatusColor(data.status)">{{ getTraceStatusLabel(data.status) }}</a-tag>
      </a-descriptions-item>
      <a-descriptions-item label="处理结果">{{ data.processResult || '-' }}</a-descriptions-item>
      <a-descriptions-item label="处理人">{{ data.processor || '-' }}</a-descriptions-item>
      <a-descriptions-item label="处理时间">{{ data.processTime || '-' }}</a-descriptions-item>
      <a-descriptions-item label="备注">{{ data.remark || '-' }}</a-descriptions-item>
    </a-descriptions>
  </a-drawer>
</template>

<script>
export default {
  name: 'WatermarkTraceDrawer',
  props: {
    visible: { type: Boolean, default: false },
    data: { type: Object, default: null }
  },
  methods: {
    getTraceStatusColor(status) {
      const map = {
        PENDING: 'orange',
        PROCESSING: 'blue',
        RESOLVED: 'green',
        IGNORED: 'default',
        TRACED: 'green',
        INVESTIGATING: 'orange',
        SUCCESS: 'green',
        PARTIAL: 'orange',
        FAILED: 'red',
        UNRESOLVED: 'red'
      }
      return map[status] || 'default'
    },
    getTraceStatusLabel(status) {
      const map = {
        PENDING: '待处理',
        PROCESSING: '处理中',
        RESOLVED: '已解决',
        IGNORED: '已忽略',
        TRACED: '已溯源',
        INVESTIGATING: '调查中',
        SUCCESS: '成功',
        PARTIAL: '部分匹配',
        FAILED: '失败',
        UNRESOLVED: '未解决'
      }
      return map[status] || status
    },
    handleClose() {
      this.$emit('update:visible', false)
      this.$emit('close')
    }
  }
}
</script>
