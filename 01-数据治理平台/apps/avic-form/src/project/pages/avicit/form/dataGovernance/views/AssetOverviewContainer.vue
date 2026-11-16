<!--
  资产总览 — Container 组件（V5.3 资产目录模块精简 + M6 资产运营）
  合并：资产目录 + 资产盘点 + 资产运营
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="asset-overview">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="catalog" tab="资产目录">
          <AssetCatalogView />
        </a-tab-pane>
        <a-tab-pane key="inventory" tab="资产盘点">
          <AssetInventoryView @navigate="handleNavigate" />
        </a-tab-pane>
        <a-tab-pane key="operations" tab="资产运营">
          <AssetOperationsView @navigate="handleNavigate" />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import AssetCatalogView from './AssetCatalogView.vue'
import AssetInventoryView from './AssetInventoryView.vue'
import AssetOperationsView from './AssetOperationsView.vue'

export default {
  name: 'AssetOverviewContainer',
  components: {
    AssetCatalogView,
    AssetInventoryView,
    AssetOperationsView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'catalog'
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
.asset-overview {
  padding: 0;
}
</style>
