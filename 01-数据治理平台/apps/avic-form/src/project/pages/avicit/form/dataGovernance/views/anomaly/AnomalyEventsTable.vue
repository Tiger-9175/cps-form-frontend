<template>
  <a-card :bordered="false" size="small">
    <a-table
      :columns="eventColumns"
      :data-source="eventList"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      size="middle"
      @change="$emit('table-change', $event)"
    >
      <span slot="evUser" slot-scope="text, record">{{ record.userName || record.userId }}</span>
      <span slot="evEventType" slot-scope="text, record">{{ getEventTypeLabel(record.eventType) }}</span>
      <span slot="evSeverity" slot-scope="text, record">
        <a-tag :color="getSeverityColor(record.severityLevel)">{{ getSeverityLabel(record.severityLevel) }}</a-tag>
      </span>
      <span slot="evRiskScore" slot-scope="text, record">
        <a-progress
          :percent="record.riskScore || 0"
          :stroke-color="getRiskScoreColor(record.riskScore)"
          :show-info="false"
          size="small"
          style="width: 80px; display: inline-block;"
        />
        <span style="margin-left: 6px; font-size: 12px;">{{ record.riskScore }}</span>
      </span>
      <span slot="evStatus" slot-scope="text, record">
        <a-badge :status="getEventStatusBadge(record.status)" :text="getEventStatusLabel(record.status)" />
      </span>
      <span slot="evAction" slot-scope="text, record">
        <a-space>
          <a-button v-if="record.status === 'UNTREATED'" type="link" size="small" @click="$emit('confirm', record)">确认</a-button>
          <a-button v-if="record.status === 'UNTREATED'" type="link" size="small" @click="$emit('ignore', record)">忽略</a-button>
          <a-button v-if="record.status === 'UNTREATED'" type="link" size="small" @click="$emit('false-positive', record)">标记误报</a-button>
          <a-button type="link" size="small" @click="$emit('view-detail', record)">详情</a-button>
        </a-space>
      </span>
    </a-table>
    <div v-if="eventList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
      <a-empty description="暂无异常事件" />
    </div>
  </a-card>
</template>

<script>
export default {
  name: 'AnomalyEventsTable',
  props: {
    eventList: { type: Array, default: function () { return [] } },
    loading: { type: Boolean, default: false },
    pagination: { type: Object, default: function () { return {} } }
  },
  data () {
    return {
      eventColumns: [
        { title: '用户', key: 'evUser', width: 100, scopedSlots: { customRender: 'evUser' } },
        { title: '事件类型', key: 'evEventType', width: 120, scopedSlots: { customRender: 'evEventType' } },
        { title: '严重级别', key: 'evSeverity', width: 80, scopedSlots: { customRender: 'evSeverity' } },
        { title: '风险评分', key: 'evRiskScore', width: 140, scopedSlots: { customRender: 'evRiskScore' } },
        { title: '偏离倍率', dataIndex: 'deviationRatio', key: 'deviationRatio', width: 80 },
        { title: '检测时间', dataIndex: 'detectTime', key: 'detectTime', width: 160 },
        { title: '状态', key: 'evStatus', width: 80, scopedSlots: { customRender: 'evStatus' } },
        { title: '操作', key: 'evAction', width: 240, scopedSlots: { customRender: 'evAction' }, align: 'center' }
      ]
    }
  },
  methods: {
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

    getEventStatusBadge (status) {
      const map = {
        UNTREATED: 'processing',
        OPEN: 'processing',
        CONFIRMED: 'success',
        ACKNOWLEDGED: 'success',
        IGNORED: 'default',
        FALSE_POSITIVE: 'warning',
        PENDING: 'default',
        INVESTIGATING: 'processing',
        RESOLVED: 'success'
      }
      return map[status] || 'default'
    },

    getEventStatusLabel (status) {
      const map = {
        UNTREATED: '未处理',
        OPEN: '待处理',
        CONFIRMED: '已确认',
        ACKNOWLEDGED: '已确认',
        IGNORED: '已忽略',
        FALSE_POSITIVE: '误报',
        PENDING: '待处理',
        INVESTIGATING: '调查中',
        RESOLVED: '已解决'
      }
      return map[status] || status
    },

    getRiskScoreColor (score) {
      if (score >= 80) return '#cf1322'
      if (score >= 60) return '#fa8c16'
      if (score >= 40) return '#fadb14'
      return '#52c41a'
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
