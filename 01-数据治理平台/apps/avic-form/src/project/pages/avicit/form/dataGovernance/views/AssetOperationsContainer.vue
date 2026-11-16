<!--
  资产运营 — Container 组件（V5.3 资产目录模块精简）
  合并：资产运营看板 + 数据价值评估 + 审批中心
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="asset-operations">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="dashboard" tab="运营看板">
          <AssetOperationsView @navigate="handleNavigate" />
        </a-tab-pane>
        <a-tab-pane key="cold-heat" tab="冷热识别">
          <DataColdHeatView />
        </a-tab-pane>
        <a-tab-pane key="retire" tab="退役分析">
          <AssetRetireAnalysisView />
        </a-tab-pane>
        <a-tab-pane key="assessment" tab="价值评估">
          <DataValueAssessmentView />
        </a-tab-pane>
        <a-tab-pane key="approval" tab="审批中心">
          <AssetApprovalView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import AssetOperationsView from './AssetOperationsView.vue'
import DataColdHeatView from './DataColdHeatView.vue'
import AssetRetireAnalysisView from './AssetRetireAnalysisView.vue'
import DataValueAssessmentView from './DataValueAssessmentView.vue'
import AssetApprovalView from './AssetApprovalView.vue'

export default {
  name: 'AssetOperationsContainer',
  components: {
    AssetOperationsView,
    DataColdHeatView,
    AssetRetireAnalysisView,
    DataValueAssessmentView,
    AssetApprovalView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'dashboard'
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    handleNavigate(data) {
      this.$emit('navigate', data)
    },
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
.asset-operations {
  padding: 0;
}
</style>
