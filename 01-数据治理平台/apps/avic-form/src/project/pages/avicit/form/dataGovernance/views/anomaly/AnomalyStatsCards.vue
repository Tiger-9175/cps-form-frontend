<template>
  <a-row :gutter="16" style="margin-top: 16px;">
    <a-col :span="6">
      <a-card :bordered="false" size="small" class="stat-card stat-today">
        <span class="stat-label">今日异常</span>
        <div class="stat-value">{{ stats.todayTotal }}</div>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card :bordered="false" size="small" class="stat-card stat-untreated">
        <span class="stat-label">未处理</span>
        <div class="stat-value">{{ stats.untreated }}</div>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card :bordered="false" size="small" class="stat-card stat-highrisk">
        <span class="stat-label">高风险</span>
        <div class="stat-value">{{ stats.highRisk }}</div>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card :bordered="false" size="small" class="stat-card stat-fpr">
        <span class="stat-label">误报率</span>
        <div class="stat-value">{{ stats.falsePositiveRate }}</div>
      </a-card>
    </a-col>
  </a-row>
</template>

<script>
export default {
  name: 'AnomalyStatsCards',
  props: {
    stats: {
      type: Object,
      default: function () {
        return { todayTotal: 0, untreated: 0, highRisk: 0, falsePositiveRate: '0%' }
      }
    }
  }
}
</script>

<style lang="less" scoped>
.stat-card {
  border-left: 4px solid transparent;
  text-align: center;

  &.stat-today { border-left-color: #1890ff; }
  &.stat-untreated { border-left-color: #fa8c16; }
  &.stat-highrisk { border-left-color: #cf1322; }
  &.stat-fpr { border-left-color: #52c41a; }

  .stat-label {
    font-size: 13px;
    color: #888;
    display: block;
    margin-bottom: 4px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: 700;
    color: #1a1a2e;
    font-family: 'SF Mono', 'Consolas', monospace;
  }
}
</style>
