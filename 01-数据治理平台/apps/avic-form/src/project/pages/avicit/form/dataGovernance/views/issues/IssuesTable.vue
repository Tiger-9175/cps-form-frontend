<!--
  质量问题表格组件
  功能：vxe-table 展示问题列表，支持展开行、复选框、操作列
-->
<template>
  <vxe-table
    ref="issueTable"
    :data="issues"
    border
    stripe
    height="600"
    :expand-config="{ trigger: 'default' }"
    :scroll-y="{enabled: true, gt: 200}"
  >
    <vxe-column type="expand" width="50" title="">
      <template v-slot:content="{ row }">
        <a-descriptions bordered size="small" :column="1" style="margin: 8px 0;">
          <a-descriptions-item label="触发规则">
            <span v-if="row.ruleName">{{ row.ruleName }}</span>
            <span v-else style="color: #999;">-</span>
            <a-tag v-if="row.ruleType" :color="getRuleTypeTagColor(row.ruleType)" style="margin-left: 4px;">
              {{ getRuleTypeTextByRuleType(row.ruleType) }}
            </a-tag>
            <a-tag v-if="row.issueType === 'MISSING_INDEX'" color="orange" style="margin-left: 4px;">暂未实现</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="检查逻辑">
            {{ getCheckLogicDesc(row) }}
          </a-descriptions-item>
          <a-descriptions-item label="建议修复">
            {{ row.suggestion || '-' }}
          </a-descriptions-item>
        </a-descriptions>
      </template>
    </vxe-column>
    <vxe-column field="tableName" title="表名" min-width="160"></vxe-column>
    <vxe-column field="tablespace" title="表空间" width="140"></vxe-column>
    <vxe-column field="issueType" title="问题类型" width="130">
      <template v-slot="{ row }">
        <a-tag :color="getRuleTypeTagColor(row.issueType)">
          <a-icon :type="getRuleTypeIcon(row.issueType)" style="margin-right: 2px;" />
          {{ getRuleTypeText(row.issueType) }}
        </a-tag>
      </template>
    </vxe-column>
    <vxe-column field="columnName" title="相关列" width="120">
      <template v-slot="{ row }">
        <span v-if="row.columnName">{{ row.columnName }}</span>
        <span v-else style="color: #999;">-</span>
      </template>
    </vxe-column>
    <vxe-column field="severity" title="严重级别" width="90">
      <template #default="{ row }">
        <a-tag v-if="row.severity" :color="severityColor(row.severity)">
          {{ severityText(row.severity) }}
        </a-tag>
      </template>
    </vxe-column>
    <vxe-column field="description" title="描述" min-width="220" show-overflow="title"></vxe-column>
    <!-- 任务关联（方案A，2026-09-12）：最近命中该问题的检查任务；历史数据为空显示 — -->
    <vxe-column field="lastTaskId" title="最近发现任务" width="120">
      <template #default="{ row }">
        <span v-if="row.lastTaskId">#{{ row.lastTaskId }}</span>
        <span v-else style="color: #999;">—</span>
      </template>
    </vxe-column>
    <vxe-column field="hitCount" title="命中次数" width="90">
      <template #default="{ row }">
        <span v-if="row.hitCount">{{ row.hitCount }}</span>
        <span v-else style="color: #999;">—</span>
      </template>
    </vxe-column>
    <vxe-column field="status" title="状态" width="110">
      <template v-slot="{ row }">
        <a-tag :color="getIssueStatusColor(row.status)">
          <a-icon :type="getIssueStatusIcon(row.status)" style="margin-right: 2px;" />
          {{ getIssueStatusText(row.status) }}
        </a-tag>
      </template>
    </vxe-column>
    <!-- 操作列（2026-09-12 收敛为只读）
         原有「标记已修复 / 忽略 / 修复(MISSING_FK) / 取消已修复 / 取消忽略」等写操作已迁往
         「整改中心 → 问题处置」页签。本模块定位是"对检查结果的查询"，不再承载状态处置 ——
         同一批动作散落在两个模块会造成职责重叠与口径分叉。 -->
    <vxe-column title="操作" width="110" fixed="right">
      <template v-slot="{ row }">
        <a-button size="small" type="link" @click="$emit('timeline', row)">
          <a-icon type="history" />时间线
        </a-button>
      </template>
    </vxe-column>
  </vxe-table>
</template>

<script>
import {
  ISSUE_STATUS_MAP,
  ISSUE_TYPE_TO_RULE_TYPE_MAP,
  getDefaultCheckLogic,
  getStatusVisual,
  getRuleTypeVisual,
  getSeverityVisual
} from '@projectPages/avicit/form/dataGovernance/utils/status-visual'

export default {
  name: 'IssuesTable',
  props: {
    issues: { type: Array, default: () => [] },
    ruleList: { type: Array, default: () => [] }
  },
  methods: {
    severityColor(s) {
      return getSeverityVisual(s).tagColor
    },
    severityText(s) {
      return getSeverityVisual(s).text
    },
    getRuleTypeTagColor(issueType) {
      return getRuleTypeVisual(issueType).tagColor
    },
    getRuleTypeText(issueType) {
      return getRuleTypeVisual(issueType).text
    },
    getRuleTypeIcon(issueType) {
      return getRuleTypeVisual(issueType).icon
    },
    getRuleTypeTextByRuleType(ruleType) {
      return getRuleTypeVisual(ruleType).text
    },
    getIssueStatusColor(status) {
      return getStatusVisual(status, ISSUE_STATUS_MAP).tagColor
    },
    getIssueStatusText(status) {
      return getStatusVisual(status, ISSUE_STATUS_MAP).text
    },
    getIssueStatusIcon(status) {
      return getStatusVisual(status, ISSUE_STATUS_MAP).icon
    },
    getCheckLogicDesc(row) {
      const ruleType = row.ruleType || ISSUE_TYPE_TO_RULE_TYPE_MAP[row.issueType] || row.issueType
      const matchedRule = this.ruleList.find(r => r.ruleType === ruleType)
      if (matchedRule && matchedRule.checkLogicDesc) {
        return matchedRule.checkLogicDesc
      }
      return getDefaultCheckLogic(ruleType)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../../styles/variables.less';

::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.btn-undo-fix {
  color: @warning-color !important;
}

.btn-undo-fix:hover {
  color: darken(@warning-color, 10%) !important;
}

.btn-undo-ignore {
  color: @success-color !important;
}

.btn-undo-ignore:hover {
  color: darken(@success-color, 10%) !important;
}
</style>
