<!--
  关系管理 — Container 组件（V5.3 血缘与关系模块精简）
  合并：关系发现 + 关系配置 + 人工审查 + 审查历史
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="relation-manage">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="discovery" tab="关系发现">
          <RelationDiscoveryView />
        </a-tab-pane>
        <a-tab-pane key="config" tab="关系配置">
          <RelationConfigView :page-params="pageParams" />
        </a-tab-pane>
        <a-tab-pane key="review" tab="人工审查">
          <ReviewView />
        </a-tab-pane>
        <a-tab-pane key="history" tab="审查历史">
          <ReviewHistoryView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import RelationDiscoveryView from './RelationDiscoveryView.vue'
import RelationConfigView from './RelationConfigView.vue'
import ReviewView from './ReviewView.vue'
import ReviewHistoryView from './ReviewHistoryView.vue'

export default {
  name: 'RelationManageContainer',
  components: {
    RelationDiscoveryView,
    RelationConfigView,
    ReviewView,
    ReviewHistoryView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'discovery'
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    /**
     * 当 pageParams.openAdd 为真时自动切换到"关系配置"Tab
     * 用于 SchemaBrowser"配置关联关系"按钮跳转
     */
    checkAutoTabFromParams() {
      var params = this.pageParams || {}
      if (params.activeTab) {
        this.activeTab = params.activeTab
      }
      if (params.openAdd === true || params.openAdd === 'true') {
        this.activeTab = 'config'
      }
    }
  }
}
</script>

<style scoped>
.relation-manage {
  padding: 0;
}
</style>
