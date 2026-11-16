<!--
  变更日志数据表格组件
  功能：展示变更记录列表，支持复选框多选、影响评估、确认/异议操作
-->
<template>
  <vxe-table
    ref="changeTable"
    :data="filteredChanges"
    border
    stripe
    height="600"
    :scroll-y="{ enabled: true, gt: 200 }"
    @checkbox-all="handleCheckboxChange"
    @checkbox-change="handleCheckboxChange"
  >
    <!-- 复选框列 -->
    <vxe-column type="checkbox" width="50" />
    <!-- 表名列 -->
    <vxe-column field="tableName" title="表名" min-width="160"></vxe-column>
    <!-- 表空间列 -->
    <vxe-column field="tablespace" title="表空间" min-width="120"></vxe-column>
    <!-- 变更类型列 -->
    <vxe-column field="changeType" title="变更类型" width="100">
      <template v-slot="{ row }">
        <a-tag :color="getChangeTypeColor(row.changeType)" size="small">
          {{ getChangeTypeText(row.changeType) }}
        </a-tag>
      </template>
    </vxe-column>
    <!-- 列名列 -->
    <vxe-column field="columnName" title="列名" min-width="130"></vxe-column>
    <!-- 旧值列 -->
    <vxe-column field="oldValue" title="旧值" min-width="140" show-overflow="title"></vxe-column>
    <!-- 新值列 -->
    <vxe-column field="newValue" title="新值" min-width="140" show-overflow="title"></vxe-column>
    <!-- 异议原因列 -->
    <vxe-column field="remark" title="异议原因" min-width="160" show-overflow="title">
      <template v-slot="{ row }">
        <span v-if="row.isConfirmed == 2 && row.remark" style="color: #ff4d4f; font-size: 12px;">{{ row.remark }}</span>
        <span v-else style="color: #bfbfbf;">-</span>
      </template>
    </vxe-column>
    <!-- 变更时间列 -->
    <vxe-column field="changeTime" title="变更时间" width="170"></vxe-column>
    <!-- 操作列 -->
    <vxe-column title="操作" width="220">
      <template v-slot="{ row }">
        <a-button v-if="hasImpactAnalysis(row.changeType)" size="small" type="link" @click="$emit('show-impact', row)">
          <a-icon type="apartment" />影响评估
        </a-button>
        <!-- 待确认状态 -->
        <template v-if="row.isConfirmed == 0">
          <a-button size="small" type="link" @click="$emit('confirm', row.id)">确认</a-button>
          <a-button size="small" type="link" style="color: #ff4d4f;" @click="$emit('reject', row.id)">异议</a-button>
        </template>
        <!-- 已确认状态 -->
        <a-tag v-else-if="row.isConfirmed == 1" color="green" size="small" style="margin-left: 4px;">
          <a-icon type="check-circle" style="margin-right: 2px;" />
          已确认
        </a-tag>
        <!-- 有异议状态 -->
        <template v-else-if="row.isConfirmed == 2">
          <a-tag color="red" size="small" style="margin-left: 4px;">
            <a-icon type="close-circle" style="margin-right: 2px;" />
            有异议
          </a-tag>
          <a-button size="small" type="link" @click="$emit('cancel-objection', row.id)">取消异议</a-button>
        </template>
      </template>
    </vxe-column>
  </vxe-table>
</template>

<script>
import { getChangeTypeVisual } from '@projectPages/avicit/form/dataGovernance/utils/status-visual'

export default {
  name: 'ChangesTable',
  props: {
    filteredChanges: { type: Array, default: () => [] }
  },
  methods: {
    getChangeTypeColor(type) { return getChangeTypeVisual(type).tagColor },
    getChangeTypeText(type) { return getChangeTypeVisual(type).text },
    hasImpactAnalysis(changeType) {
      return changeType && ['ADD_COLUMN', 'MODIFY_COLUMN', 'DROP_COLUMN'].includes(changeType)
    },
    handleCheckboxChange() {
      const table = this.$refs.changeTable
      if (table) {
        this.$emit('checkbox-change', table.getCheckboxRecords())
      }
    }
  }
}
</script>
