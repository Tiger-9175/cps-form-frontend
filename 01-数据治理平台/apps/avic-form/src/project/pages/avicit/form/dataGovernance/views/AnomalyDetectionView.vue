<!--
  异常行为检测页面（Container）
  职责：数据获取、子组件协调、业务逻辑
-->
<template>
  <div class="anomaly-detection-page"><AnomalyStatsCards :stats="stats" />

    <a-tabs v-model="activeTab" @change="onTabChange" style="margin-top: 16px;">
      <a-tab-pane key="events" tab="异常事件">
        <AnomalyEventsTable
          :event-list="eventList"
          :loading="loading"
          :pagination="pagination"
          @table-change="handleTableChange"
          @confirm="handleConfirm"
          @ignore="handleIgnore"
          @false-positive="handleFalsePositive"
          @view-detail="openDetailDrawer"
        />
      </a-tab-pane>

      <a-tab-pane key="rules" tab="告警规则">
        <AnomalyRulesTable
          :alert-rule-list="alertRuleList"
          :loading="loading"
          :pagination="rulePagination"
          @table-change="handleRuleTableChange"
          @edit-rule="openRuleModal"
          @delete-rule="deleteRule"
        />
      </a-tab-pane>
    </a-tabs>

    <AnomalyEventDetailDrawer
      :visible.sync="detailDrawerVisible"
      :event="selectedEvent"
      @close="detailDrawerVisible = false"
      @confirm="handleConfirm"
      @ignore="handleIgnore"
      @false-positive="handleFalsePositive"
    />

    <AnomalyRuleModal
      :visible.sync="ruleModalVisible"
      :rule="ruleForm"
      :submitting="submitting"
      @close="ruleModalVisible = false"
      @submit="submitRule"
    />
  </div>
</template>

<script>

import securityService from '@projectPages/avicit/form/dataGovernance/data/securityService'
import AnomalyStatsCards from './anomaly/AnomalyStatsCards.vue'
import AnomalyEventsTable from './anomaly/AnomalyEventsTable.vue'
import AnomalyRulesTable from './anomaly/AnomalyRulesTable.vue'
import AnomalyEventDetailDrawer from './anomaly/AnomalyEventDetailDrawer.vue'
import AnomalyRuleModal from './anomaly/AnomalyRuleModal.vue'

const { AnomalyEvent, AnomalyAlertRule } = securityService

export default {
  name: 'AnomalyDetectionView',
  components: {
    AnomalyStatsCards,
    AnomalyEventsTable,
    AnomalyRulesTable,
    AnomalyEventDetailDrawer,
    AnomalyRuleModal
  },

  data () {
    return {
      loading: false,
      submitting: false,
      activeTab: 'events',
      stats: { todayTotal: 0, untreated: 0, highRisk: 0, falsePositiveRate: '0%' },
      eventList: [],
      alertRuleList: [],
      pagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      rulePagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      detailDrawerVisible: false,
      selectedEvent: null,
      ruleModalVisible: false,
      ruleForm: { id: null, ruleName: '', eventType: 'BURST_ACCESS', deviationThreshold: 2.0, riskWeight: 1.0, notifyChannels: '', status: 'ACTIVE', description: '' }
    }
  },

  mounted () {
    this.loadData()
  },

  methods: {
    onTabChange (key) {
      this.activeTab = key
      this.pagination.current = 1
      this.loadData()
    },

    async loadData () {
      this.loading = true
      try {
        if (this.activeTab === 'events') {
          const [listRes, statsRes] = await Promise.all([
            AnomalyEvent.list('', '', this.pagination.current, this.pagination.pageSize),
            AnomalyEvent.getStats()
          ])
          this.eventList = (listRes.data || []).map(e => ({
            ...e,
            user: e.user || e.assignee || 'unknown',
            severityLevel: e.severity || e.severityLevel,
            riskScore: e.riskScore || (e.severity === 'CRITICAL' ? 95 : e.severity === 'HIGH' ? 80 : 50),
            accessType: e.accessType || 'SQL_QUERY',
            deviationRatio: e.deviationRatio || e.deviation,
            detectTime: e.detectTime || e.eventTime,
            status: e.status || 'PENDING'
          }))
          this.pagination.total = listRes.total || 0
          // 统计卡片
          const total = statsRes.total || 0
          const bySeverity = statsRes.bySeverity || {}
          this.stats = {
            todayTotal: total,
            untreated: (this.eventList || []).filter(e => e.status === 'PENDING' || e.status === 'OPEN').length,
            highRisk: (bySeverity.HIGH || 0) + (bySeverity.CRITICAL || 0),
            falsePositiveRate: total > 0
              ? Math.round(((bySeverity.FALSE_POSITIVE || 0) / total) * 100) + '%'
              : '0%'
          }
        } else {
          const res = await AnomalyAlertRule.list('', '', this.rulePagination.current, this.rulePagination.pageSize)
          this.alertRuleList = (res.data || []).map(r => ({
            ...r,
            ruleName: r.ruleName || r.name,
            deviationThreshold: r.deviationThreshold || r.threshold || 'N/A',
            riskWeight: r.riskWeight || 1.0,
            notifyChannels: r.notifyChannels || 'EMAIL',
            status: r.status === 'ENABLED' ? 'ACTIVE' : (r.status === 'DISABLED' ? 'INACTIVE' : (r.status || 'ACTIVE'))
          }))
          this.rulePagination.total = res.total || 0
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('数据加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    handleTableChange (pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadData()
    },

    handleRuleTableChange (pag) {
      this.rulePagination.current = pag.current
      this.rulePagination.pageSize = pag.pageSize
      this.loadData()
    },

    openDetailDrawer (record) {
      this.selectedEvent = record
      this.detailDrawerVisible = true
    },

    async updateEventStatus (record, newStatus, successMsg) {
      try {
        const res = await AnomalyEvent.update(record.id, { status: newStatus })
        if (res && res.success === false) {
          this.$message.error(res.message || '操作失败')
          return
        }
        this.$message.success(successMsg)
        // 本地同步状态
        const item = this.eventList.find(e => e.id === record.id)
        if (item) item.status = newStatus
        if (this.selectedEvent && this.selectedEvent.id === record.id) {
          this.selectedEvent.status = newStatus
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('操作失败')
        }
      }
    },

    handleConfirm (record) {
      // 与 DB 约束 CK_AE_STATUS（OPEN/ACKNOWLEDGED/RESOLVED/FALSE_POSITIVE）对齐
      this.updateEventStatus(record, 'ACKNOWLEDGED', '已确认异常事件')
    },

    handleIgnore (record) {
      this.updateEventStatus(record, 'RESOLVED', '已解决异常事件')
    },

    handleFalsePositive (record) {
      this.updateEventStatus(record, 'FALSE_POSITIVE', '已标记为误报')
    },

    openRuleModal (record) {
      if (record) {
        this.ruleForm = { ...record }
      } else {
        this.ruleForm = { id: null, ruleName: '', eventType: 'BURST_ACCESS', deviationThreshold: 2.0, riskWeight: 1.0, notifyChannels: '', status: 'ACTIVE', description: '' }
      }
      this.ruleModalVisible = true
    },

    async submitRule (formData) {
      this.submitting = true
      try {
        const payload = {
          ruleName: formData.ruleName,
          name: formData.ruleName,
          eventType: formData.eventType,
          deviationThreshold: formData.deviationThreshold,
          threshold: formData.deviationThreshold,
          riskWeight: formData.riskWeight,
          notifyChannels: formData.notifyChannels,
          status: formData.status,
          description: formData.description
        }
        if (formData.id) {
          const res = await AnomalyAlertRule.update(formData.id, payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '编辑失败')
            return
          }
          this.$message.success('编辑成功')
        } else {
          const res = await AnomalyAlertRule.create(payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.ruleModalVisible = false
        // 刷新规则列表
        const listRes = await AnomalyAlertRule.list('', '', this.rulePagination.current, this.rulePagination.pageSize)
        this.alertRuleList = (listRes.data || []).map(r => ({
          ...r,
          ruleName: r.ruleName || r.name,
          deviationThreshold: r.deviationThreshold || r.threshold || 'N/A',
          riskWeight: r.riskWeight || 1.0,
          notifyChannels: r.notifyChannels || 'EMAIL',
          status: r.status === 'ENABLED' ? 'ACTIVE' : (r.status === 'DISABLED' ? 'INACTIVE' : (r.status || 'ACTIVE'))
        }))
        this.rulePagination.total = listRes.total || 0
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('保存失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async deleteRule (id) {
      try {
        const res = await AnomalyAlertRule.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        // 刷新规则列表
        const listRes = await AnomalyAlertRule.list('', '', this.rulePagination.current, this.rulePagination.pageSize)
        this.alertRuleList = (listRes.data || []).map(r => ({
          ...r,
          ruleName: r.ruleName || r.name,
          deviationThreshold: r.deviationThreshold || r.threshold || 'N/A',
          riskWeight: r.riskWeight || 1.0,
          notifyChannels: r.notifyChannels || 'EMAIL',
          status: r.status === 'ENABLED' ? 'ACTIVE' : (r.status === 'DISABLED' ? 'INACTIVE' : (r.status || 'ACTIVE'))
        }))
        this.rulePagination.total = listRes.total || 0
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    }
  }
}
</script>

<style lang="less" scoped>
.anomaly-detection-page {
  padding: 0;
}
</style>
