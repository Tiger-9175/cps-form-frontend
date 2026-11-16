<!--
  变更日志筛选栏组件
  功能：关键词搜索、表空间/变更类型/确认状态筛选、日期范围选择、导出、批量确认/异议
-->
<template>
  <div class="filter-wrapper">
    <div class="filter-row">
      <!-- 关键词搜索框 -->
      <a-input-search
        :value="filterKeyword"
        placeholder="搜索表名/列名"
        allow-clear
        style="width: 200px;"
        @change="e => $emit('update:filterKeyword', e.target.value)"
      />
      <!-- 表空间筛选下拉框 -->
      <a-select
        :value="filterTablespace"
        placeholder="表空间"
        allow-clear
        style="width: 160px; margin-left: 8px;"
        @change="val => $emit('update:filterTablespace', val)"
      >
        <a-select-option v-for="ts in tablespaces" :key="ts.name || ts" :value="ts.name || ts">{{ ts.name || ts }}</a-select-option>
      </a-select>
      <!-- 变更类型筛选下拉框 -->
      <a-select
        :value="filterType"
        placeholder="变更类型"
        allow-clear
        style="width: 140px; margin-left: 8px;"
        @change="val => $emit('update:filterType', val)"
      >
        <a-select-option value="ADD_COLUMN">新增列</a-select-option>
        <a-select-option value="MODIFY_COLUMN">修改列</a-select-option>
        <a-select-option value="DROP_COLUMN">删除列</a-select-option>
      </a-select>
      <!-- 确认状态筛选下拉框 -->
      <a-select
        :value="filterStatus"
        placeholder="确认状态"
        allow-clear
        style="width: 120px; margin-left: 8px;"
        @change="val => $emit('update:filterStatus', val)"
      >
        <a-select-option :value="0">待确认</a-select-option>
        <a-select-option :value="1">已确认</a-select-option>
        <a-select-option :value="2">有异议</a-select-option>
      </a-select>
      <!-- 变更时间范围选择器 -->
      <NativeDateRangePicker
        :value="filterDateRange"
        :placeholder="['变更开始时间', '变更结束时间']"
        style="margin-left: 8px; width: 300px;"
        @input="val => $emit('update:filterDateRange', val)"
      />
      <!-- 导出按钮 -->
      <a-button @click="$emit('export')" style="margin-left: 8px;">
        <a-icon type="download" />导出
      </a-button>
      <a-divider type="vertical" style="margin-left: 16px; margin-right: 8px;" />
      <!-- 批量操作区域 -->
      <span class="batch-label">批量操作：</span>
      <a-button type="primary" :disabled="selectedCount === 0" @click="$emit('batch-confirm')" style="margin-left: 8px;">
        <a-icon type="check" />批量确认
      </a-button>
      <a-button type="danger" :disabled="selectedCount === 0" @click="$emit('batch-reject')" style="margin-left: 8px;">
        <a-icon type="close" />批量标记异议
      </a-button>
      <!-- 已选数量提示 -->
      <span v-if="selectedCount > 0" class="selected-count">已选 {{ selectedCount }} 项</span>
    </div>
  </div>
</template>

<script>
import NativeDateRangePicker from '@projectPages/avicit/form/dataGovernance/components/NativeDateRangePicker.vue'

export default {
  name: 'ChangesFilterBar',
  components: { NativeDateRangePicker },
  props: {
    filterKeyword: { type: String, default: '' },
    filterTablespace: { type: String, default: undefined },
    filterType: { type: String, default: undefined },
    filterStatus: { type: Number, default: undefined },
    filterDateRange: { type: Array, default: () => [] },
    tablespaces: { type: Array, default: () => [] },
    selectedCount: { type: Number, default: 0 }
  }
}
</script>

<style lang="less" scoped>
@import '../../styles/variables.less';

.filter-wrapper { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.filter-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.batch-label { font-size: 13px; color: @text-color-secondary; }
.selected-count { margin-left: 12px; font-size: 12px; color: @brand-primary; }
</style>
