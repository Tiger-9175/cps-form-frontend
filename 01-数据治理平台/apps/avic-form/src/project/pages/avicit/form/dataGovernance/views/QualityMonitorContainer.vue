<!--
  质量总览 — Container 组件（2026-09-11 质量模块重构清理）
  仅承载质量驾驶舱（质量分 / 检查趋势 / 问题分布 / 告警摘要）。
  已下线：巡检报告、抽样日志 —— 均为 6 栏目方案外的遗留功能
  （抽样日志前端无任何真实接口调用，巡检报告属独立的 AI 报告能力）。
-->
<template>
  <div class="quality-monitor">
    <a-card :bordered="false">
      <QualityDashboardView />
    </a-card>
  </div>
</template>

<script>
import QualityDashboardView from './QualityDashboardView.vue'

export default {
  name: 'QualityMonitorContainer',
  components: {
    QualityDashboardView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  }
}
</script>

<style scoped>
.quality-monitor {
  padding: 0;
}
</style>
