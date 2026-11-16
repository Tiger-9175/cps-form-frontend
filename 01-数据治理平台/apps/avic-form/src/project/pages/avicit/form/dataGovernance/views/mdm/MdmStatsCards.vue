<!--
  MDM 统计卡片行
  @since 2026-08-06
-->
<template>
  <a-row :gutter="16" class="stats-row">
    <a-col :span="6">
      <a-card class="stat-card">
        <a-statistic title="主数据域" :value="summary.totalDomains || 0" :loading="loading">
          <template #prefix><a-icon type="appstore" style="color: #1890ff" /></template>
        </a-statistic>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card class="stat-card">
        <a-statistic title="记录总数" :value="summary.totalRecords || 0" :loading="loading">
          <template #prefix><a-icon type="file-text" style="color: #52c41a" /></template>
        </a-statistic>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card class="stat-card">
        <a-statistic title="黄金记录" :value="summary.totalGolden || 0" :loading="loading">
          <template #prefix><a-icon type="crown" style="color: #faad14" /></template>
        </a-statistic>
      </a-card>
    </a-col>
    <a-col :span="6">
      <a-card class="stat-card">
        <a-statistic title="分发配置" :value="0" :loading="loading">
          <template #prefix><a-icon type="share-alt" style="color: #722ed1" /></template>
        </a-statistic>
      </a-card>
    </a-col>
  </a-row>
</template>

<script>
export default {
  name: 'MdmStatsCards',
  props: {
    summary: { type: Object, default: () => ({ totalDomains: 0, totalRecords: 0, totalGolden: 0 }) },
    loading: { type: Boolean, default: false }
  }
}
</script>

<style lang="less" scoped>
.stats-row {
  margin-bottom: 16px;
}
.stat-card {
  border-radius: 8px;
}
</style>
