<!--
  血缘分析 — Container 组件（V5.3 血缘与关系模块精简）
  合并：血缘影响分析 + 字段级血缘 + 数据流向地图
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="lineage-analysis">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="table" tab="血缘影响分析">
          <LineageAnalysisView />
        </a-tab-pane>
        <a-tab-pane key="field" tab="字段级血缘">
          <FieldLineageView />
        </a-tab-pane>
        <a-tab-pane key="dataflow" tab="数据流向地图">
          <DataFlowMapView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import LineageAnalysisView from './LineageAnalysisView.vue'
import FieldLineageView from './FieldLineageView.vue'
import DataFlowMapView from './DataFlowMapView.vue'

export default {
  name: 'LineageAnalysisContainer',
  components: {
    LineageAnalysisView,
    FieldLineageView,
    DataFlowMapView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'table'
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
.lineage-analysis {
  padding: 0;
}
</style>
