<!--
  安全治理 — Container 组件（V5.3 数据安全模块精简）
  合并：分类分级管理 + 敏感数据发现 + 合规要求映射
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="security-governance">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="classification" tab="分类分级管理">
          <ClassificationMainView />
        </a-tab-pane>
        <a-tab-pane key="discovery" tab="敏感数据发现">
          <SensitiveDataDiscoveryView />
        </a-tab-pane>
        <a-tab-pane key="compliance" tab="合规要求映射">
          <ComplianceMappingView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import ClassificationMainView from './ClassificationMainView.vue'
import SensitiveDataDiscoveryView from './SensitiveDataDiscoveryView.vue'
import ComplianceMappingView from './ComplianceMappingView.vue'

export default {
  name: 'SecurityGovernanceContainer',
  components: {
    ClassificationMainView,
    SensitiveDataDiscoveryView,
    ComplianceMappingView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'classification'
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
.security-governance {
  padding: 0;
}
</style>
