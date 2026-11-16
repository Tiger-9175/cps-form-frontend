<!--
  资产治理 — Container 组件（V5.3 资产目录模块精简）
  合并：分级打标 + 权属登记 + 生命周期
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="asset-governance">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="classification" tab="分级打标">
          <AssetClassificationView />
        </a-tab-pane>
        <a-tab-pane key="ownership" tab="权属登记">
          <AssetOwnershipView />
        </a-tab-pane>
        <a-tab-pane key="lifecycle" tab="生命周期">
          <AssetLifecycleView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import AssetClassificationView from './AssetClassificationView.vue'
import AssetOwnershipView from './AssetOwnershipView.vue'
import AssetLifecycleView from './AssetLifecycleView.vue'

export default {
  name: 'AssetGovernanceContainer',
  components: {
    AssetClassificationView,
    AssetOwnershipView,
    AssetLifecycleView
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
.asset-governance {
  padding: 0;
}
</style>
