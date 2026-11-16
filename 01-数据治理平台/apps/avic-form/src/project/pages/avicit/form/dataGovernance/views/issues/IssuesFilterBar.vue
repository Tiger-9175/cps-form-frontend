<!--
  质量问题筛选栏组件
  功能：筛选条件行 + 导出（只读）

  2026-09-12 变更：移除「检查范围选择器」与「执行检查」按钮。
  原因：与「检查任务 → 发起检查」调用同一后端接口（POST /quality/issues/check），功能重复；
        本模块定位为"对检查结果的查询"，不应承载"发起检查"的职责。
        原能力（按监控条目 / 全库 / 按表空间 / 按表 + 选择规则）已迁移到「检查任务」栏目。

  2026-09-12 二次变更：移除「批量操作：批量标记已修复 / 批量忽略」。
  原因：状态处置属整改职责，已统一迁往「整改中心 → 问题处置」页签，
        使「质量问题」成为纯查询模块（业务界线：质量问题查、整改中心改）。
-->
<template>
  <div>
    <!-- 筛选条件行 -->
    <div class="filter-row">
      <a-input-search
        :value="filterKeyword"
        placeholder="搜索表名"
        allow-clear
        style="width: 200px;"
        @change="onFilterKeywordChange"
      />
      <a-select :value="filterTablespace" placeholder="表空间" allow-clear style="width: 160px; margin-left: 8px;" @change="onFilterTablespaceChange">
        <a-select-option v-for="ts in tablespaces" :key="ts.name || ts" :value="ts.name || ts">{{ ts.name || ts }}</a-select-option>
      </a-select>
      <a-select :value="filterType" placeholder="问题类型" allow-clear style="width: 150px; margin-left: 8px" @change="onFilterTypeChange">
        <a-select-option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
      </a-select>
      <!-- P1-3：状态选项来自后端 9 态字典（/quality/issues/status-machine），首项为聚合项「未闭环」。
           原实现硬编码 OPEN/FIXED/IGNORED 三态，其中 FIXED 仅为历史别名、
           且缺「未闭环」，导致按状态筛选与质量分/仪表盘口径不一致。 -->
      <a-select :value="filterStatus" placeholder="状态" allow-clear style="width: 150px; margin-left: 8px" @change="onFilterStatusChange">
        <a-select-option v-for="opt in effectiveStatusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
      </a-select>
      <NativeDateRangePicker
        :value="filterDateRange"
        :placeholder="['开始时间', '结束时间']"
        style="margin-left: 8px; width: 300px;"
        @change="onFilterDateRangeChange"
      />
      <a-button @click="$emit('export')" style="margin-left: 8px;">
        <a-icon type="download" />导出
      </a-button>
    </div>
  </div>
</template>

<script>
import NativeDateRangePicker from '@projectPages/avicit/form/dataGovernance/components/NativeDateRangePicker.vue'
import { ISSUE_STATUS_FILTER_OPTIONS } from '@projectPages/avicit/form/dataGovernance/utils/status-visual'

export default {
  name: 'IssuesFilterBar',
  components: { NativeDateRangePicker },
  props: {
    filterKeyword: { type: String, default: '' },
    filterTablespace: { type: String, default: undefined },
    filterType: { type: String, default: undefined },
    filterStatus: { type: String, default: undefined },
    filterDateRange: { type: Array, default: () => [] },
    tablespaces: { type: Array, default: () => [] },
    /** 状态选项 [{value,label}]：由父组件从后端 9 态字典注入 */
    statusOptions: { type: Array, default: () => [] },
    /** 问题类型选项 [{value,label}]：由父组件从检查规则列表派生 */
    typeOptions: { type: Array, default: () => [] }
  },
  computed: {
    /** 状态选项为空时退回本地兜底表（含「未闭环」），保证筛选器始终可用 */
    effectiveStatusOptions() {
      return (this.statusOptions && this.statusOptions.length)
        ? this.statusOptions
        : ISSUE_STATUS_FILTER_OPTIONS
    }
  },
  methods: {
    onFilterKeywordChange(e) {
      this.$emit('update:filterKeyword', e.target.value)
    },
    onFilterTablespaceChange(v) {
      this.$emit('update:filterTablespace', v || undefined)
    },
    onFilterTypeChange(v) {
      this.$emit('update:filterType', v || undefined)
    },
    onFilterStatusChange(v) {
      this.$emit('update:filterStatus', v || undefined)
    },
    onFilterDateRangeChange(v) {
      this.$emit('update:filterDateRange', v)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../../styles/variables.less';

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: @space-xs;
  padding: @space-md @space-lg;
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  margin-bottom: @space-lg;
}

.selected-count {
  margin-left: @space-md;
  font-size: @font-size-sm;
  color: @brand-primary;
  font-weight: @font-weight-semibold;
}
</style>
