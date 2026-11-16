<!--
  标准应用 — Container 组件（V5.3 数据标准模块精简）
  合并：标准绑定 + 标准概览
-->
<template>
  <div class="standard-apply">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="binding" tab="标准绑定">
          <StandardBinding />
        </a-tab-pane>
        <a-tab-pane key="dashboard" tab="标准概览">
          <StandardDashboard />
        </a-tab-pane>
        <!-- 落标缺口：有数据元/术语锚点但无数据标准的字段（M1） -->
        <a-tab-pane key="gap" tab="落标缺口">
          <StandardGapView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import StandardBinding from './StandardBinding.vue'
import StandardDashboard from './StandardDashboard.vue'
import StandardGapView from './StandardGapView.vue'

export default {
  name: 'StandardApplyContainer',
  components: {
    StandardBinding,
    StandardDashboard,
    StandardGapView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'binding'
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
.standard-apply {
  padding: 0;
}
</style>
