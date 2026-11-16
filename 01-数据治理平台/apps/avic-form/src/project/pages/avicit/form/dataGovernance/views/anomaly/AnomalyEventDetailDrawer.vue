<template>
  <a-drawer
    title="异常事件详情"
    :visible="visible"
    :width="560"
    @close="onClose"
  >
    <div v-if="event">
      <a-descriptions :column="1" size="small" bordered style="margin-bottom: 16px;">
        <a-descriptions-item label="用户">{{ event.userName || event.userId }}</a-descriptions-item>
        <a-descriptions-item label="事件类型">{{ getEventTypeLabel(event.eventType) }}</a-descriptions-item>
        <a-descriptions-item label="严重级别">
          <a-tag :color="getSeverityColor(event.severityLevel)">{{ getSeverityLabel(event.severityLevel) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="风险评分">{{ event.riskScore }}</a-descriptions-item>
        <a-descriptions-item label="偏离倍率">{{ event.deviationRatio || '-' }}</a-descriptions-item>
        <a-descriptions-item label="检测时间">{{ event.detectTime }}</a-descriptions-item>
        <a-descriptions-item label="状态">{{ getEventStatusLabel(event.status) }}</a-descriptions-item>
        <a-descriptions-item label="详细描述" :span="1">{{ event.description || '-' }}</a-descriptions-item>
      </a-descriptions>

      <h4 class="detail-section-title">关联审计日志</h4>
      <a-table
        :columns="auditLogColumns"
        :data-source="event.auditLogs || []"
        :pagination="false"
        size="small"
        row-key="id"
        style="margin-bottom: 16px;"
      />

      <h4 class="detail-section-title">处理操作</h4>
      <a-space>
        <a-button v-if="event.status === 'UNTREATED'" type="primary" @click="$emit('confirm', event)">确认异常</a-button>
        <a-button v-if="event.status === 'UNTREATED'" @click="$emit('ignore', event)">忽略</a-button>
        <a-button v-if="event.status === 'UNTREATED'" @click="$emit('false-positive', event)">标记误报</a-button>
      </a-space>
    </div>
  </a-drawer>
</template>

<script>
export default {
  name: 'AnomalyEventDetailDrawer',
  props: {
    visible: { type: Boolean, default: false },
    event: { type: Object, default: function () { return null } }
  },
  data () {
    return {
      auditLogColumns: [
        { title: '时间', dataIndex: 'timestamp', key: 'timestamp', width: 160 },
        { title: '操作', dataIndex: 'action', key: 'action', width: 100 },
        { title: '目标', dataIndex: 'target', key: 'target', width: 120 },
        { title: '结果', dataIndex: 'result', key: 'result', width: 80 }
      ]
    }
  },
  methods: {
    onClose () {
      this.$emit('update:visible', false)
      this.$emit('close')
    },

    getEventTypeLabel (type) {
      const map = {
        BURST_ACCESS: '突发访问',
        OFF_HOURS_ACCESS: '非工作时间访问',
        EXCESSIVE_DOWNLOAD: '大量下载',
        UNAUTHORIZED_ATTEMPT: '越权尝试',
        DATA_EXFILTRATION: '数据外泄',
        EXCESSIVE_QUERY: '高频查询',
        MASS_EXPORT: '大量导出',
        OFFHOUR_ACCESS: '非工作时间访问',
        IP_ANOMALY: 'IP异常',
        SENSITIVE_ABUSE: '敏感数据滥用'
      }
      return map[type] || type
    },

    getSeverityColor (level) {
      const map = { LOW: 'blue', MEDIUM: 'orange', HIGH: 'red', CRITICAL: '#f50' }
      return map[level] || 'default'
    },

    getSeverityLabel (level) {
      const map = { LOW: '低', MEDIUM: '中', HIGH: '高', CRITICAL: '严重' }
      return map[level] || level
    },

    getEventStatusLabel (status) {
      const map = {
        UNTREATED: '未处理',
        CONFIRMED: '已确认',
        IGNORED: '已忽略',
        FALSE_POSITIVE: '误报',
        PENDING: '待处理',
        INVESTIGATING: '调查中',
        RESOLVED: '已解决'
      }
      return map[status] || status
    }
  }
}
</script>

<style lang="less" scoped>
.detail-section-title {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 12px;
  padding-left: 8px;
  border-left: 3px solid #1890ff;
}
</style>
