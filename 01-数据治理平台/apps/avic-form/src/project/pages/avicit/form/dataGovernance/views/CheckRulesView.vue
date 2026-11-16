<!--
  检查规则页面视图组件（V5.3：嵌入 QualityRuleContainer，去除 SubPageLayout 外层包裹）
  功能：提供数据质量检查规则的管理页面，集成CheckRulesPanel组件实现规则配置和管理，
        及索引推荐功能
-->
<template>
  <div class="check-rules-inner">
    <a-tabs v-model="activeTab" class="check-rules-tabs" type="card" :animated="false">
      <a-tab-pane key="rules" tab="检查规则">
        <CheckRulesPanel />
      </a-tab-pane>
      <a-tab-pane key="index-rec" tab="索引推荐">
        <IndexRecommendPanel />
      </a-tab-pane>
    </a-tabs>
  </div>
</template>
<script>
import CheckRulesPanel from '../components/CheckRulesPanel.vue'
import IndexRecommendPanel from '../components/IndexRecommendPanel.vue'


export default {
  name: 'CheckRulesView',
  components: { CheckRulesPanel, IndexRecommendPanel},
  data: function() {
    return {
      activeTab: 'rules'
    }
  },
  mounted() {
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';

.check-rules-tabs {
  ::v-deep .ant-tabs-bar {
    margin-bottom: 0;
  }
}
</style>
