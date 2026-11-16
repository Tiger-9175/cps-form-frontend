<!--
  变更日志页面视图组件（Container）
  功能：编排子组件，负责数据获取、事件协调，不包含渲染逻辑
-->
<template>
  <SubPageLayout group="change" title="变更日志" icon="swap" :badge-count="badgeCount">
    <template #filter>
      <div v-if="activeTab === 'logs'">
        <ChangesFilterBar
          :filter-keyword.sync="filterKeyword"
          :filter-tablespace.sync="filterTablespace"
          :filter-type.sync="filterType"
          :filter-status.sync="filterStatus"
          :filter-date-range.sync="filterDateRange"
          :tablespaces="tablespaces"
          :selected-count="selectedChanges.length"
          @export="exportChanges"
          @batch-confirm="batchConfirm"
          @batch-reject="batchReject"
        />
      </div>
    </template>
    <a-tabs v-model="activeTab" default-active-key="logs">
      <a-tab-pane key="logs" tab="变更日志">
        <ChangesTable
          :filtered-changes="filteredChanges"
          @checkbox-change="handleCheckboxChange"
          @confirm="confirmChange"
          @reject="rejectChange"
          @cancel-objection="cancelObjection"
          @show-impact="showImpactModal"
        />
      </a-tab-pane>
      <a-tab-pane key="rules" tab="监控规则">
        <ChangeMonitorRulesPanel />
      </a-tab-pane>
      <a-tab-pane key="tasks" tab="检查任务">
        <CheckTaskList />
      </a-tab-pane>
    </a-tabs>
    <ChangesImpactModal
      :visible="impactModalVisible"
      :impact-row="currentImpactRow"
      @close="impactModalVisible = false"
    />
  </SubPageLayout>
</template>

<script>
import SubPageLayout from './SubPageLayout.vue'
import ChangeMonitorRulesPanel from '../components/ChangeMonitorRulesPanel.vue'
import CheckTaskList from '../components/CheckTaskList.vue'
import ChangesFilterBar from './changes/ChangesFilterBar.vue'
import ChangesTable from './changes/ChangesTable.vue'
import ChangesImpactModal from './changes/ChangesImpactModal.vue'
import schemaService from '../data/schemaService'
import monitorService from '../data/monitorService'
import { showPrompt } from '../utils/antd-prompt'
import { get } from '../utils/request'

export default {
  name: 'ChangeLogView',
  components: { SubPageLayout, ChangeMonitorRulesPanel, CheckTaskList, ChangesFilterBar, ChangesTable, ChangesImpactModal },
  data() {
    return {
      changes: [],
      filterKeyword: '',
      filterTablespace: undefined,
      filterType: undefined,
      filterStatus: undefined,
      filterDateRange: [],
      tablespaces: [],
      selectedChanges: [],
      pageNum: 1,
      pageSize: 20,
      total: 0,
      impactModalVisible: false,
      currentImpactRow: null,
      activeTab: 'logs',
      filterWeekStart: '',
      filterWeekEnd: '',
      monitorRules: [],
      reminderTimer: null
    }
  },
  computed: {
    badgeCount() { return this.changes.filter(c => c.isConfirmed == 0 || c.isConfirmed == 2).length },
    filteredChanges() { return this.changes }
  },
  async mounted() {
    try {
      const query = (this.$route && this.$route.query) ? this.$route.query : {}
      if (query.status !== undefined && query.status !== null) this.filterStatus = parseInt(query.status, 10)
      if (query.weekStart) this.filterWeekStart = query.weekStart
      if (query.weekEnd) this.filterWeekEnd = query.weekEnd
      this.tablespaces = await schemaService.getTablespaces()
      await this.loadPageData()
      this.loadMonitorRules()
      var self = this
      this.reminderTimer = setInterval(function () {
        if (!self.monitorRules) return
        var now = Date.now()
        for (var i = 0; i < self.monitorRules.length; i++) {
          var rule = self.monitorRules[i]
          if (!rule.enabled || !rule.lastRunTime) continue
          var hours = (now - new Date(rule.lastRunTime).getTime()) / 3600000
          if (hours > 24) {
            if (self.$notification) {
              self.$notification.info({ message: '变更监控提醒', description: '规则"' + rule.ruleName + '"已超过24小时未执行，建议手动触发' })
            }
          }
        }
        self.loadMonitorRules()
      }, 300000)
    } catch (e) { console.error('[ChangeLogView] 初始化失败:', e) }
  },
  async activated() { await this.loadPageData() },
  beforeDestroy() {
    if (this.reminderTimer) { clearInterval(this.reminderTimer); this.reminderTimer = null }
  },
  methods: {
    async loadMonitorRules() {
      try { var res = await get('/changes/monitor-rules'); this.monitorRules = res.data || [] }
      catch (e) { console.warn('[ChangeLogView] 加载监控规则失败', e) }
    },
    parseImpact(impactInfo) {
      if (!impactInfo || typeof impactInfo !== 'string' || impactInfo.trim() === '') return null
      try { const p = JSON.parse(impactInfo); return p && typeof p === 'object' ? p : null } catch (e) { return null }
    },
    async loadPageData() {
      const params = { pageNum: this.pageNum, pageSize: this.pageSize, days: 30, tablespace: this.filterTablespace || '', changeType: this.filterType || '', isConfirmed: this.filterStatus, keyword: this.filterKeyword || '' }
      const res = await monitorService.getChangesPage(params)
      const raw = res.data || []
      this.changes = raw.map(c => ({ ...c, impactData: this.parseImpact(c.impactInfo) }))
      this.total = res.total || 0
    },
    async loadChanges() { await this.loadPageData() },
    showImpactModal(row) { this.currentImpactRow = row; this.impactModalVisible = true },
    handleCheckboxChange(records) { this.selectedChanges = records },
    async batchConfirm() {
      if (!this.selectedChanges.length) return
      const ids = this.selectedChanges.map(c => c.id)
      this.$confirm({
        title: '批量确认', content: `确定要批量确认选中的 ${ids.length} 条变更记录吗？`, okText: '确认', cancelText: '取消',
        onOk: async () => {
          try {
            const res = await monitorService.batchConfirmChanges(ids)
            if (!res.success) { this.$message.warning(res.message || '批量确认失败'); return }
            this.$message.success(`批量确认成功，共 ${ids.length} 条`)
            this.selectedChanges = []; this.loadChanges()
          } catch (err) { console.error('批量确认失败', err); this.$message.error('批量确认失败，请稍后重试') }
        }
      })
    },
    async batchReject() {
      if (!this.selectedChanges.length) return
      const ids = this.selectedChanges.map(c => c.id)
      showPrompt(this, '请输入异议原因', '批量标记异议', {
        confirmButtonText: '确定', cancelButtonText: '取消', inputPlaceholder: '如：未经审批擅自修改字段',
        inputValidator: (v) => v && v.trim() ? true : '异议原因不能为空'
      }).then(async ({ value }) => {
        try {
          const res = await monitorService.batchRejectChanges(ids, value.trim())
          if (!res.success) { this.$message.warning(res.message || '批量标记异议失败'); return }
          this.$message.success(`批量标记异议成功，共 ${ids.length} 条`)
          this.selectedChanges = []; this.loadChanges()
        } catch (err) { console.error('批量标记异议失败', err); this.$message.error('批量标记异议失败，请稍后重试') }
      }).catch((err) => { console.error('批量标记异议失败:', err) })
    },
    async confirmChange(id) {
      try {
        const res = await monitorService.confirmChange(id)
        if (!res.success) { this.$message.warning(res.message || '确认失败'); return }
        this.$message.success('已确认'); this.loadChanges()
      } catch (err) { console.error('确认变更失败', err); this.$message.error('确认变更失败，请稍后重试') }
    },
    async rejectChange(id) {
      showPrompt(this, '请输入异议原因', '标记异议', {
        confirmButtonText: '确定', cancelButtonText: '取消', inputPlaceholder: '如：未经审批擅自修改字段',
        inputValidator: (v) => v && v.trim() ? true : '异议原因不能为空'
      }).then(async ({ value }) => {
        try {
          const res = await monitorService.rejectChange(id, { remark: value.trim() })
          if (!res.success) { this.$message.warning(res.message || '标记异议失败'); return }
          this.$message.success('已标记异议'); this.loadChanges()
        } catch (err) { console.error('标记异议失败', err); this.$message.error('标记异议失败，请稍后重试') }
      }).catch((err) => { console.error('标记异议失败:', err) })
    },
    async cancelObjection(id) {
      this.$confirm({
        title: '取消异议', content: '取消异议后，该变更将回到"待确认"状态，异议原因将被清除。是否继续？', okText: '确定取消', cancelText: '再想想',
        onOk: async () => {
          try {
            const res = await monitorService.cancelObjection(id)
            if (!res.success) { this.$message.warning(res.message || '取消异议失败'); return }
            this.$message.success('已取消异议，回到待确认状态'); this.loadChanges()
          } catch (err) { console.error('取消异议失败', err); this.$message.error('取消异议失败，请稍后重试') }
        }
      })
    },
    exportToCSV(data, columns, filename) {
      const header = columns.map(c => c.title).join(',')
      const rows = data.map(r => columns.map(c => '"' + String(r[c.key] || '').replace(/"/g, '""') + '"').join(',')).join('\n')
      const csv = '\uFEFF' + header + '\n' + rows
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob); link.download = filename + '.csv'; link.click()
    },
    exportChanges() {
      const cols = [
        { key: 'tableName', title: '表名' }, { key: 'tablespace', title: '表空间' },
        { key: 'changeType', title: '变更类型' }, { key: 'columnName', title: '列名' },
        { key: 'oldValue', title: '旧值' }, { key: 'newValue', title: '新值' },
        { key: 'isConfirmed', title: '状态' }, { key: 'remark', title: '异议原因' }, { key: 'changeTime', title: '变更时间' }
      ]
      this.exportToCSV(this.filteredChanges, cols, '变更日志列表')
    }
  }
}
</script>
