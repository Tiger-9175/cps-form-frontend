<template>
  <a-card title="改进建议追踪" size="small">
    <a-table
      :columns="columns"
      :data-source="improvements"
      :pagination="false"
      size="small"
      row-key="id"
    >
      <span slot="priority" slot-scope="text, record">
          <a-tag :color="record.priority === 'HIGH' ? 'red' : record.priority === 'MEDIUM' ? 'gold' : 'blue'">
            {{ record.priority === 'HIGH' ? '高' : record.priority === 'MEDIUM' ? '中' : '低' }}
          </a-tag>
        </span>
        <span slot="status" slot-scope="text, record">
          <a-tag :color="statusColor(record.status)">
            {{ statusText(record.status) }}
          </a-tag>
        </span>
        <span slot="operation" slot-scope="text, record">
          <a-button type="link" size="small" @click="$emit('navigate', record.dimCode)">去处理</a-button>
          <template v-if="record.status === 'OPEN' || record.status === 'IN_PROGRESS'">
            <a-button type="link" size="small" @click="handleUpdate(record, 'RESOLVED')">解决</a-button>
            <a-button type="link" size="small" danger @click="handleUpdate(record, 'DISMISSED')">驳回</a-button>
          </template>
          <span v-else style="color: #94A3B8">--</span>
        </span>
    </a-table>
  </a-card>
</template>

<script>
import { Modal } from 'ant-design-vue'

export default {
  name: 'ImprovementList',
  props: {
    improvements: { type: Array, default: () => [] }
  },
  emits: ['update', 'navigate'],
  computed: {
    columns() {
      return [
        { title: '优先级', dataIndex: 'priority', key: 'priority', width: 90, scopedSlots: { customRender: 'priority' } },
        { title: '建议标题', dataIndex: 'title', key: 'title', ellipsis: true },
        { title: '维度', dataIndex: 'dimName', key: 'dimName', width: 110 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '责任人', dataIndex: 'assignee', key: 'assignee', width: 90, align: 'center' },
        { title: '操作', key: 'operation', width: 210, scopedSlots: { customRender: 'operation' } }
      ]
    }
  },
  methods: {
    statusColor(s) {
      return { OPEN: 'orange', IN_PROGRESS: 'blue', RESOLVED: 'green', CLOSED: 'gray', DISMISSED: 'red' }[s] || 'default'
    },
    statusText(s) {
      return { OPEN: '待处理', IN_PROGRESS: '处理中', RESOLVED: '已解决', CLOSED: '已关闭', DISMISSED: '已驳回' }[s] || s
    },
    handleUpdate(record, status) {
      const label = status === 'RESOLVED' ? '解决' : '驳回'
      Modal.confirm({
        title: `确认${label}`,
        content: `确定将"${record.title}"标记为${label}吗？`,
        onOk: () => {
          this.$emit('update', record.id, { status })
        }
      })
    }
  }
}
</script>
