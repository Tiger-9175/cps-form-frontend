<!--
  溯源记录表格组件
  功能：展示溯源记录列表，支持查看详情、处理操作
-->
<template>
  <a-card :bordered="false" size="small">
    <a-table
      :columns="traceColumns"
      :data-source="traceLogList"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      size="middle"
      @change="$emit('table-change', $event)"
    >
      <span slot="traceContent" slot-scope="text, record">
        <span style="font-family: 'SF Mono', 'Consolas', monospace; font-size: 12px;">{{ record.watermarkContent }}</span>
      </span>
      <span slot="traceStatus" slot-scope="text, record">
        <a-tag :color="getTraceStatusColor(record.status)">{{ getTraceStatusLabel(record.status) }}</a-tag>
      </span>
      <span slot="traceAction" slot-scope="text, record">
        <a-space>
          <a-button type="link" size="small" @click="$emit('view-detail', record)">详情</a-button>
          <a-button type="link" size="small" @click="$emit('process', record)">处理</a-button>
        </a-space>
      </span>
    </a-table>
    <div v-if="traceLogList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
      <a-empty description="暂无溯源记录" />
    </div>
  </a-card>
</template>

<script>
export default {
  name: 'WatermarkTraceTable',
  props: {
    traceLogList: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    pagination: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      traceColumns: [
        { title: '水印内容', key: 'traceContent', width: 200, scopedSlots: { customRender: 'traceContent' } },
        { title: '泄露URL', dataIndex: 'leakUrl', key: 'leakUrl', width: 220, ellipsis: true },
        { title: '泄露时间', dataIndex: 'leakTime', key: 'leakTime', width: 160 },
        { title: '状态', key: 'traceStatus', width: 80, scopedSlots: { customRender: 'traceStatus' } },
        { title: '处理结果', dataIndex: 'processResult', key: 'processResult', width: 120, ellipsis: true },
        { title: '操作', key: 'traceAction', width: 120, scopedSlots: { customRender: 'traceAction' }, align: 'center' }
      ]
    }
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
    }
  }
}
</script>

<style lang="less" scoped>
.empty-hint {
  text-align: center;
  padding: 48px 0;
}
</style>
