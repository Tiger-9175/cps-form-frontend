<!--
  指标数据管理 — Container 组件（M4 模块）
  合并：指标目录 + 口径管理 + 血缘追溯
-->
<template>
  <div class="indicator-management">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="list" tab="指标目录">
          <IndicatorList />
        </a-tab-pane>
        <a-tab-pane key="caliber" tab="口径管理">
          <IndicatorCaliber />
        </a-tab-pane>
        <a-tab-pane key="lineage" tab="血缘追溯">
          <IndicatorLineage />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import IndicatorList from './IndicatorList.vue'
import IndicatorCaliber from './IndicatorCaliber.vue'
import IndicatorLineage from './IndicatorLineage.vue'

export default {
  name: 'IndicatorManagementContainer',
  components: {
    IndicatorList,
    IndicatorCaliber,
    IndicatorLineage
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'list'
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
.indicator-management {
  padding: 0;
}
</style>
