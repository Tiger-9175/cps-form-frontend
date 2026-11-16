<!--
  业务术语管理 — Container 组件（M1）
  合并：术语字典 + 字段映射 + 术语审核 + 版本历史 + 统计分析
  遵循 SecurityOverviewContainer 的 a-tabs type="card" 模式
-->
<template>
  <div class="terminology-management">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="dict" tab="术语字典">
          <TermDictView />
        </a-tab-pane>
        <a-tab-pane key="mapping" tab="字段映射">
          <TermFieldMapping />
        </a-tab-pane>
        <a-tab-pane key="review" tab="术语审核">
          <TermReviewView />
        </a-tab-pane>
        <a-tab-pane key="version" tab="版本历史">
          <TermVersionView />
        </a-tab-pane>
        <a-tab-pane key="stats" tab="统计分析">
          <TermStatsView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import TermDictView from './TermDictView.vue'
import TermFieldMapping from './TermFieldMapping.vue'
import TermReviewView from './TermReviewView.vue'
import TermVersionView from './TermVersionView.vue'
import TermStatsView from './TermStatsView.vue'

export default {
  name: 'TerminologyManagementContainer',
  components: {
    TermDictView,
    TermFieldMapping,
    TermReviewView,
    TermVersionView,
    TermStatsView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'dict'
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
.terminology-management {
  padding: 0;
}
</style>
