<!--
  安全总览 — Container 组件（V5.3 数据安全模块精简）
  合并：风险总览 + 审计日志 + 异常行为检测
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="security-overview">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="risk" tab="风险总览">
          <RiskOverviewView />
        </a-tab-pane>
        <a-tab-pane key="audit" tab="审计日志">
          <AuditLogView />
        </a-tab-pane>
        <a-tab-pane key="anomaly" tab="异常行为检测">
          <AnomalyDetectionView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import RiskOverviewView from './RiskOverviewView.vue'
import AuditLogView from './AuditLogView.vue'
import AnomalyDetectionView from './AnomalyDetectionView.vue'

export default {
  name: 'SecurityOverviewContainer',
  components: {
    RiskOverviewView,
    AuditLogView,
    AnomalyDetectionView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'risk'
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    checkAutoTabFromParams() {
      var params = this.pageParams || {}
      if (params.activeTab) {
        this.activeTab = params.activeTab
      }
    }
  }
}
</script>

<style scoped>
.security-overview {
  padding: 0;
}
</style>
