<template>
  <a-card :bordered="false" size="small">
    <a-table
      :columns="ruleColumns"
      :data-source="alertRuleList"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      size="middle"
      @change="$emit('table-change', $event)"
    >
      <span slot="ruleName" slot-scope="text, record">{{ record.ruleName }}</span>
      <span slot="ruleEventType" slot-scope="text, record">{{ getEventTypeLabel(record.eventType) }}</span>
      <span slot="ruleThreshold" slot-scope="text, record">{{ record.deviationThreshold }}</span>
      <span slot="ruleStatus" slot-scope="text, record">
        <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status === 'ACTIVE' ? '启用' : '停用'" />
      </span>
      <span slot="ruleAction" slot-scope="text, record">
        <a-space>
          <a-button type="link" size="small" @click="$emit('edit-rule', record)">编辑</a-button>
          <a-popconfirm
            title="确定删除该规则？"
            ok-text="确定"
            cancel-text="取消"
            @confirm="$emit('delete-rule', record.id)"
          >
            <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
          </a-popconfirm>
        </a-space>
      </span>
    </a-table>
    <div v-if="alertRuleList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
      <a-empty description="暂无告警规则" />
    </div>
  </a-card>
</template>

<script>
export default {
  name: 'AnomalyRulesTable',
  props: {
    alertRuleList: { type: Array, default: function () { return [] } },
    loading: { type: Boolean, default: false },
    pagination: { type: Object, default: function () { return {} } }
  },
  data () {
    return {
      ruleColumns: [
        { title: '规则名', key: 'ruleName', width: 140, scopedSlots: { customRender: 'ruleName' } },
        { title: '事件类型', key: 'ruleEventType', width: 120, scopedSlots: { customRender: 'ruleEventType' } },
        { title: '偏离阈值', key: 'ruleThreshold', width: 80, scopedSlots: { customRender: 'ruleThreshold' } },
        { title: '风险权重', dataIndex: 'riskWeight', key: 'riskWeight', width: 80 },
        { title: '通知渠道', dataIndex: 'notifyChannels', key: 'notifyChannels', width: 140, ellipsis: true },
        { title: '状态', key: 'ruleStatus', width: 80, scopedSlots: { customRender: 'ruleStatus' } },
        { title: '操作', key: 'ruleAction', width: 140, scopedSlots: { customRender: 'ruleAction' }, align: 'center' }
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
