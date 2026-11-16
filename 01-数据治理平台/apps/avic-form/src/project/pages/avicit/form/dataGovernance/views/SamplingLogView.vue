<!--
  抽样日志视图组件（V5.3：嵌入 QualityMonitorContainer，去除 SubPageLayout 外层包裹）
  功能：展示数据质量抽样日志记录和抽样规则管理
-->
<template>
  <div class="sampling-log-inner">
    <a-tabs v-model="activeTab" type="card" :animated="false">
      <a-tab-pane key="log" tab="抽样日志">
        <SamplingLogPanel />
      </a-tab-pane>
      <a-tab-pane key="rules" tab="抽样规则">
        <SamplingRulesPanel />
      </a-tab-pane>
    </a-tabs>
  </div>
</template>
<script>
import SamplingLogPanel from '../components/SamplingLogPanel.vue'
import SamplingRulesPanel from '../components/SamplingRulesPanel.vue'
export default {
  name: 'SamplingLogView',
  components: { SamplingLogPanel, SamplingRulesPanel },
  data() {
    return {
      activeTab: 'log'
    }
  },
  mounted() {
  }
}
</script>
